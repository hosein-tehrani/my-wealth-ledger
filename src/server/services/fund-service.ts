import { available, exceedsPrecision, isZero, normalizeForAsset, q, ZERO } from "@/lib/quantity";
import { Prisma } from "@prisma/client";
import { assetTypeOf, IRR_CODE, SEED_ASSETS } from "@/lib/assets";
import { formatQuantity } from "@/lib/formatting/number";
import { precisionOf } from "@/lib/assets";
import { prisma, transaction, type Tx } from "../db/prisma";
import { errors } from "../errors";
import { FundRepository } from "../repositories/fund-repository";
import { PersonalBoxRepository } from "../repositories/personal-box-repository";
import { AssetCatalogRepository } from "../repositories/asset-catalog-repository";
import { TransactionRepository } from "../repositories/transaction-repository";
import { UserRepository } from "../repositories/user-repository";
import { AssetBoxService, ownedBox } from "./asset-box-service";
import { ValuationService } from "./valuation-service";

/**
 * FundService — fund creation, membership, boxes, and member-level money
 * movements. Lifecycle termination (cancel/complete) lives in
 * FundLifecycleService.
 *
 * Invariants enforced here:
 *  * A terminal fund (CANCELLED | COMPLETED) is READ-ONLY forever.
 *  * Contributions never reduce totalOwned — they raise `allocated`.
 *  * A member may only ever move their OWN FundAllocation.
 *  * The owner has management power, never financial power over others.
 */

export type FundStatus = "ACTIVE" | "CANCELLED" | "COMPLETED";

export const FundService = {
  async list(userId: string) {
    const funds = await FundRepository.listForUser(userId);
    return funds.map((fund) => {
      const boxes = fund.boxes.map((box) => {
        const rows = fund.allocations.filter((allocation) => allocation.fundBoxId === box.id);
        const total = rows.reduce((acc, row) => acc.plus(q(row.amount)), ZERO);
        const mine = rows
          .filter((row) => row.userId === userId)
          .reduce((acc, row) => acc.plus(q(row.amount)), ZERO);
        return {
          id: box.id,
          name: box.name,
          assetCode: box.assetCode,
          color: box.color,
          total: total.toString(),
          myShare: mine.toString(),
        };
      });
      return {
        id: fund.id,
        name: fund.name,
        description: fund.description,
        color: fund.color,
        status: fund.status as FundStatus,
        isOwner: fund.ownerId === userId,
        memberCount: fund.members.length,
        boxes,
        targetEnabled: fund.targetEnabled,
        targetAmount: fund.targetAmount?.toString() ?? null,
        targetAssetCode: fund.targetAssetCode,
        createdAt: fund.createdAt.toISOString(),
        closedAt: fund.closedAt?.toISOString() ?? null,
      };
    });
  },

  /** Fund detail read model. Every member sees the full ownership breakdown. */
  async detail(userId: string, fundId: string, displayAssetCode = IRR_CODE) {
    const fund = await requireMembership(userId, fundId);

    const boxes = fund.boxes.map((box) => {
      const rows = fund.allocations.filter((allocation) => allocation.fundBoxId === box.id);
      const total = rows.reduce((acc, row) => acc.plus(q(row.amount)), ZERO);
      return {
        id: box.id,
        name: box.name,
        assetCode: box.assetCode,
        assetType: box.assetType,
        color: box.color,
        total: total.toString(),
        myShare: (rows.find((row) => row.userId === userId)?.amount ?? "0").toString(),
        shares: rows
          .filter((row) => q(row.amount).gt(0))
          .map((row) => ({
            userId: row.userId,
            displayName: displayName(row.user),
            amount: row.amount.toString(),
            percent: total.lte(0) ? 0 : Number(q(row.amount).div(total).mul(100).toFixed(2)),
          })),
      };
    });

    const activity = await FundRepository.fundTransactions(fundId, 40);
    const target = await targetProgress(fund, boxes);
    const valuation = await currentFundValue(boxes, displayAssetCode);

    return {
      id: fund.id,
      name: fund.name,
      description: fund.description,
      color: fund.color,
      status: fund.status as FundStatus,
      isOwner: fund.ownerId === userId,
      ownerName: displayName(fund.owner),
      createdAt: fund.createdAt.toISOString(),
      closedAt: fund.closedAt?.toISOString() ?? null,
      cancelledAt: fund.cancelledAt?.toISOString() ?? null,
      completedAt: fund.completedAt?.toISOString() ?? null,
      target,
      valuation,
      members: fund.members.map((member) => ({
        userId: member.userId,
        displayName: displayName(member.user),
        role: member.role as "OWNER" | "MEMBER",
      })),
      boxes,
      transactions: activity.map((item) => ({
        id: item.id,
        assetCode: item.assetCode,
        amount: item.amount.toString(),
        direction: item.direction as "IN" | "OUT",
        type: item.type,
        note: item.note,
        actorName: item.user.firstName ?? item.user.username,
        createdAt: item.createdAt.toISOString(),
      })),
    };
  },

  async create(
    userId: string,
    input: {
      name: string;
      description?: string;
      color: string;
      targetAmount?: string;
      targetAssetCode?: string;
    },
  ) {
    let targetAmount: string | null = null;
    let targetAssetCode: string | null = null;
    if (input.targetAmount && input.targetAmount.length > 0) {
      targetAssetCode = (input.targetAssetCode || IRR_CODE).toUpperCase();
      const catalogEntry = await AssetCatalogRepository.find(targetAssetCode);
      if (!catalogEntry || !catalogEntry.enabled) {
        throw errors.validation("واحد هدف انتخاب‌شده پشتیبانی نمی‌شود.");
      }
      targetAmount = assertFundAmount(input.targetAmount, targetAssetCode).toString();
    }
    return transaction(async (tx) => {
      const fund = await FundRepository.create(
        {
          name: input.name,
          description: input.description ?? null,
          color: input.color,
          ownerId: userId,
          targetAmount,
          targetAssetCode,
        },
        tx,
      );
      await FundRepository.addMember({ fundId: fund.id, userId, role: "OWNER" }, tx);
      // A new fund gets exactly one box: Toman. Nothing else is auto-created.
      await createBox(fund.id, IRR_CODE, undefined, undefined, tx);
      await FundRepository.logActivity(
        { fundId: fund.id, actorId: userId, action: "FUND_CREATED", meta: { name: fund.name } },
        tx,
      );
      return { id: fund.id };
    });
  },

  async addBox(
    userId: string,
    fundId: string,
    input: { assetCode: string; name?: string; color?: string },
  ) {
    const fund = await requireOwner(userId, fundId);
    assertActive(fund.status as FundStatus);

    const catalogEntry = await AssetCatalogRepository.find(input.assetCode);
    if (!catalogEntry || !catalogEntry.enabled) {
      throw errors.validation("این دارایی در حال حاضر پشتیبانی نمی‌شود.");
    }
    const duplicate = await FundRepository.findBoxByAsset(fundId, input.assetCode);
    if (duplicate) throw errors.conflict("این صندوق قبلاً باکسی برای این دارایی دارد.");

    try {
      const box = await transaction((tx) =>
        createBox(fundId, input.assetCode, input.name, input.color, tx),
      );
      return { id: box.id };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw errors.conflict("این صندوق قبلاً باکسی برای این دارایی دارد.");
      }
      throw error;
    }
  },

  async addMember(userId: string, fundId: string, identifier: string) {
    const fund = await requireOwner(userId, fundId);
    assertActive(fund.status as FundStatus);

    const invitee = await UserRepository.findByIdentifier(identifier);
    if (!invitee || invitee.status !== "ACTIVE") {
      throw errors.notFound("کاربری با این شناسه پیدا نشد.");
    }
    const existing = await FundRepository.findActiveMember(fundId, invitee.id);
    if (existing) throw errors.conflict("این کاربر همین حالا عضو صندوق است.");

    await transaction(async (tx) => {
      await FundRepository.addMember({ fundId, userId: invitee.id, role: "MEMBER" }, tx);
      await FundRepository.logActivity(
        { fundId, actorId: userId, action: "MEMBER_ADDED", meta: { userId: invitee.id } },
        tx,
      );
    });
    return { userId: invitee.id };
  },

  /**
   * Contribute from a personal box into a fund box of the SAME asset.
   * totalOwned is untouched; `allocated` rises. available = total - allocated.
   */
  async contribute(
    userId: string,
    fundId: string,
    target: { fundBoxId?: string; assetCode?: string },
    rawAmount: string,
  ) {
    return transaction(async (tx) => {
      const fund = await loadFund(fundId, tx);
      assertActive(fund.status as FundStatus);
      const member = await FundRepository.findActiveMember(fundId, userId, tx);
      if (!member) throw errors.forbidden();

      const requestedFundBox = target.fundBoxId
        ? await FundRepository.findBox(target.fundBoxId, tx)
        : null;
      if (target.fundBoxId && requestedFundBox?.fundId !== fundId) {
        throw errors.notFound("باکس صندوق پیدا نشد.");
      }
      const requestedAssetCode = requestedFundBox?.assetCode ?? target.assetCode;
      if (!requestedAssetCode) throw errors.notFound("باکس صندوق پیدا نشد.");

      // The personal box is checked before creating a missing fund box. The
      // whole operation is still one DB transaction, but this also lets the new
      // fund box inherit the exact personal-box colour.
      const amount = assertFundAmount(rawAmount, requestedAssetCode);
      const personalBox = await PersonalBoxRepository.findByAsset(userId, requestedAssetCode, tx);
      if (!personalBox) {
        throw errors.validation("این باکس در دارایی‌های شما تعریف نشده است.");
      }
      const usable = available(
        personalBox.totalOwned as unknown as string,
        personalBox.allocated as unknown as string,
      );
      if (amount.gt(usable)) {
        throw errors.insufficient(
          `موجودی قابل استفاده کافی نیست. حداکثر ${formatQuantity(usable, requestedAssetCode, { withUnit: true })} می‌توانی به صندوق منتقل کنی.`,
        );
      }

      // Rule 13: create the missing fund box atomically with the transfer.
      const fundBox = target.fundBoxId
        ? requestedFundBox
        : await resolveOrCreateBox(fundId, requestedAssetCode, personalBox.color, tx);
      if (!fundBox || fundBox.fundId !== fundId) throw errors.notFound("باکس صندوق پیدا نشد.");
      const fundBoxId = fundBox.id;

      const ok = await PersonalBoxRepository.applyDelta(personalBox.id, q(0), amount, tx);
      if (!ok) throw errors.insufficient();

      await upsertAllocationDelta(fund.id, fundBox, userId, amount, tx);

      await TransactionRepository.record(
        {
          userId,
          personalBoxId: personalBox.id,
          fundId,
          fundBoxId,
          assetCode: fundBox.assetCode,
          amount,
          direction: "OUT",
          type: "FUND_CONTRIBUTION",
          note: fund.name,
        },
        tx,
      );
      await FundRepository.recordFundTransaction(
        {
          fundId,
          userId,
          fundBoxId,
          assetCode: fundBox.assetCode,
          amount,
          direction: "IN",
          type: "FUND_CONTRIBUTION",
        },
        tx,
      );
      return { ok: true };
    });
  },

  /** A member withdraws from their OWN share only (spec §3 rule 2). */
  async withdraw(userId: string, fundId: string, fundBoxId: string, rawAmount: string) {
    return transaction(async (tx) => {
      const fund = await loadFund(fundId, tx);
      assertActive(fund.status as FundStatus);
      const member = await FundRepository.findActiveMember(fundId, userId, tx);
      if (!member) throw errors.forbidden();

      const fundBox = await FundRepository.findBox(fundBoxId, tx);
      if (!fundBox || fundBox.fundId !== fundId) throw errors.notFound("باکس صندوق پیدا نشد.");

      const amount = assertFundAmount(rawAmount, fundBox.assetCode);
      const allocation = await FundRepository.findAllocation(fundBoxId, userId, tx);
      if (!allocation || q(allocation.amount).lt(amount)) {
        throw errors.insufficient("سهم تو در این باکس صندوق کمتر از این مقدار است.");
      }

      const ok = await FundRepository.applyAllocationDelta(fundBoxId, userId, amount.neg(), tx);
      if (!ok) throw errors.insufficient();

      const personalBox = await AssetBoxService.ensureBox(
        userId,
        fundBox.assetCode,
        fundBox.color,
        tx,
      );
      const released = await PersonalBoxRepository.applyDelta(
        personalBox.id,
        q(0),
        amount.neg(),
        tx,
      );
      if (!released) throw errors.internal();

      await TransactionRepository.record(
        {
          userId,
          personalBoxId: personalBox.id,
          fundId,
          fundBoxId,
          assetCode: fundBox.assetCode,
          amount,
          direction: "IN",
          type: "FUND_WITHDRAWAL",
          note: fund.name,
        },
        tx,
      );
      await FundRepository.recordFundTransaction(
        {
          fundId,
          userId,
          fundBoxId,
          assetCode: fundBox.assetCode,
          amount,
          direction: "OUT",
          type: "FUND_WITHDRAWAL",
        },
        tx,
      );
      return { ok: true };
    });
  },
};

// ---------------------------------------------------------------------------
// Shared helpers, used by FundLifecycleService too.
// ---------------------------------------------------------------------------

/** A terminal fund is permanently read-only (spec: lifecycle rule 1). */
export function assertActive(status: FundStatus) {
  if (status === "CANCELLED") {
    throw errors.conflict("این صندوق لغو شده و فقط برای مشاهده تاریخچه در دسترس است.");
  }
  if (status === "COMPLETED") {
    throw errors.conflict("این صندوق تکمیل شده و فقط برای مشاهده تاریخچه در دسترس است.");
  }
}

export function assertFundAmount(rawAmount: string, assetCode: string) {
  const amount = q(rawAmount);
  if (!amount.isFinite() || amount.lte(0)) {
    throw errors.validation("مقدار باید بزرگ‌تر از صفر باشد.");
  }
  if (exceedsPrecision(amount, assetCode)) {
    throw errors.precision(`برای این دارایی حداکثر ${precisionOf(assetCode)} رقم اعشار مجاز است.`);
  }
  return normalizeForAsset(amount, assetCode);
}

export async function loadFund(fundId: string, db: Tx = prisma) {
  const fund = await FundRepository.findById(fundId, db);
  if (!fund) throw errors.notFound("این صندوق پیدا نشد.");
  return fund;
}

export async function requireMembership(userId: string, fundId: string, db: Tx = prisma) {
  const fund = await loadFund(fundId, db);
  const member = fund.members.find((candidate) => candidate.userId === userId);
  if (!member && fund.ownerId !== userId) throw errors.forbidden();
  return fund;
}

/** Management authority only. Owners never move another member's assets. */
export async function requireOwner(userId: string, fundId: string, db: Tx = prisma) {
  const fund = await loadFund(fundId, db);
  if (fund.ownerId !== userId)
    throw errors.forbidden("فقط مدیر صندوق می‌تواند این کار را انجام دهد.");
  return fund;
}

export async function upsertAllocationDelta(
  fundId: string,
  fundBox: { id: string; assetCode: string },
  userId: string,
  delta: ReturnType<typeof q>,
  tx: Tx,
) {
  const existing = await FundRepository.findAllocation(fundBox.id, userId, tx);
  if (!existing) {
    await FundRepository.createAllocation(
      { fundId, fundBoxId: fundBox.id, userId, assetCode: fundBox.assetCode },
      tx,
    );
  }
  const ok = await FundRepository.applyAllocationDelta(fundBox.id, userId, delta, tx);
  if (!ok) throw errors.insufficient();
}

/**
 * Fund target progress. Every box total is converted to Rial and then to the
 * target unit, so a mixed-asset fund still has one comparable number.
 * Any unavailable price makes the whole progress unavailable (never a fake 0).
 */
async function targetProgress(
  fund: { targetEnabled: boolean; targetAmount: unknown; targetAssetCode: string | null },
  boxes: { assetCode: string; total: string }[],
) {
  if (!fund.targetEnabled || !fund.targetAmount || !fund.targetAssetCode) return null;
  const targetAssetCode = fund.targetAssetCode;
  const targetAmount = fund.targetAmount.toString();

  let rial = ZERO;
  let unavailable = false;
  for (const box of boxes) {
    if (q(box.total).lte(0)) continue;
    const valued = await ValuationService.toRial(box.total, box.assetCode);
    if (valued.convertedValue === null) {
      unavailable = true;
      continue;
    }
    rial = rial.plus(q(valued.convertedValue));
  }

  const converted =
    targetAssetCode === IRR_CODE
      ? rial.toString()
      : (await ValuationService.fromRial(rial, targetAssetCode)).convertedValue;

  if (converted === null || unavailable) {
    return { targetAmount, targetAssetCode, currentValue: null, percent: null, unavailable: true };
  }
  const percent = q(targetAmount).lte(0)
    ? 0
    : Number(q(converted).div(q(targetAmount)).mul(100).toFixed(2));
  return {
    targetAmount,
    targetAssetCode,
    currentValue: converted,
    percent: Math.min(percent, 999),
    unavailable,
  };
}

/** Returns the fund box for an asset, creating it when absent (rule 13). */
export async function resolveOrCreateBox(
  fundId: string,
  assetCode: string,
  inheritedColor: string | undefined,
  tx: Tx,
) {
  const existing = await FundRepository.findBoxByAsset(fundId, assetCode, tx);
  if (existing) return existing;
  const catalogEntry = await AssetCatalogRepository.find(assetCode, tx);
  if (!catalogEntry || !catalogEntry.enabled) {
    throw errors.validation("این دارایی در حال حاضر پشتیبانی نمی‌شود.");
  }
  return createBox(fundId, assetCode, undefined, inheritedColor, tx);
}

async function currentFundValue(
  boxes: { assetCode: string; total: string }[],
  displayAssetCode: string,
) {
  const catalogEntry = await AssetCatalogRepository.find(displayAssetCode);
  if (!catalogEntry || !catalogEntry.enabled) {
    throw errors.validation("واحد نمایش ارزش صندوق پشتیبانی نمی‌شود.");
  }
  const nonEmpty = boxes.filter((box) => q(box.total).gt(0));
  const result = await ValuationService.valuePortfolio(
    nonEmpty.map((box) => ({ assetCode: box.assetCode, total: box.total, allocated: "0" })),
    displayAssetCode,
  );
  return {
    assetCode: displayAssetCode,
    currentValue: result.valuationStatus === "UNAVAILABLE" ? null : result.totalDisplay,
    status: result.valuationStatus,
    priceTime: result.oldestPriceTime,
  };
}

async function createBox(
  fundId: string,
  assetCode: string,
  name: string | undefined,
  color: string | undefined,
  tx: Tx,
) {
  const catalogEntry = await AssetCatalogRepository.find(assetCode, tx);
  const sortOrder =
    assetCode === IRR_CODE ? 0 : (await FundRepository.maxBoxSortOrder(fundId, tx)) + 1;
  return FundRepository.createBox(
    {
      fundId,
      assetCode,
      assetType: catalogEntry?.assetType ?? assetTypeOf(assetCode),
      name: name ?? catalogEntry?.labelFa ?? assetCode,
      color:
        color ??
        SEED_ASSETS.find((asset) => asset.assetCode === assetCode)?.defaultColor ??
        "#5A6A8A",
      sortOrder,
    },
    tx,
  );
}

export function displayName(user: {
  username: string;
  firstName?: string | null;
  lastName?: string | null;
}): string {
  const full = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
  return full.length > 0 ? full : user.username;
}

export { isZero };

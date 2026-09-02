import { proportionalSplit, sum } from "@/lib/allocation";
import { precisionOf } from "@/lib/assets";
import { formatQuantity } from "@/lib/formatting/number";
import { Decimal, exceedsPrecision, q, ZERO } from "@/lib/quantity";
import { transaction, type Tx } from "../db/prisma";
import { errors } from "../errors";
import { FundRepository } from "../repositories/fund-repository";
import { PersonalBoxRepository } from "../repositories/personal-box-repository";
import { TransactionRepository } from "../repositories/transaction-repository";
import { AssetBoxService } from "./asset-box-service";
import { assertActive, displayName, loadFund, requireOwner, type FundStatus } from "./fund-service";

/**
 * FundLifecycleService — the two terminal fund operations.
 *
 * CANCEL  : nothing was spent. Every member gets their exact invested quantity
 *           back. Fund balances become zero.
 * COMPLETE: the owner declares, per box, how much was genuinely CONSUMED.
 *           The consumed part leaves the members' `totalOwned` for good (it was
 *           really spent). The remainder returns to personal boxes.
 *
 * Both run inside ONE database transaction. A failure anywhere leaves the fund
 * exactly as it was — never half-closed.
 *
 * Per-member accounting for completion, for a member holding `share` who ends
 * up receiving `ret` back:
 *
 *   allocated  -= share          (their whole stake leaves the fund)
 *   totalOwned -= share - ret    (the part that was consumed / handed over)
 *
 * With proportional distribution `ret = share - consumed_i`, so totalOwned falls
 * by exactly what that member consumed. With manual distribution the difference
 * is an ownership transfer between members, and the sum of all differences is
 * always zero — no quantity is created or destroyed beyond `consumed`.
 */

export type DistributionMode = "PROPORTIONAL" | "MANUAL";

export interface CompletionBoxPlan {
  fundBoxId: string;
  /** How much of this box was genuinely spent. 0 <= consumed <= box total. */
  consumed: string;
  /** How the UNCONSUMED remainder is handed back. */
  distribution: DistributionMode;
  /** Required for MANUAL: exact per-member remainder amounts. */
  shares?: { userId: string; amount: string }[];
}

export const FundLifecycleService = {
  /**
   * Read model for the completion screen: per box the total, each member's
   * share, and the proportional split that will be applied if the owner does
   * not choose manual distribution. Pure preview — writes nothing.
   */
  async completionPreview(userId: string, fundId: string, consumedByBox?: Record<string, string>) {
    const fund = await requireOwner(userId, fundId);
    assertActive(fund.status as FundStatus);

    const boxes = fund.boxes.map((box) => {
      const rows = fund.allocations
        .filter((allocation) => allocation.fundBoxId === box.id && q(allocation.amount).gt(0))
        .map((allocation) => ({
          userId: allocation.userId,
          displayName: displayName(allocation.user),
          share: q(allocation.amount),
        }));
      const total = sum(rows.map((row) => row.share));
      const requested = consumedByBox?.[box.id];
      const consumed = clampConsumed(requested ?? "0", total, box.assetCode);
      const remainder = total.minus(consumed);
      const consumedSplit = proportionalSplit(
        rows.map((row) => row.share),
        consumed,
        precisionOf(box.assetCode),
      );

      return {
        fundBoxId: box.id,
        name: box.name,
        assetCode: box.assetCode,
        color: box.color,
        total: total.toString(),
        consumed: consumed.toString(),
        remainder: remainder.toString(),
        members: rows.map((row, index) => ({
          userId: row.userId,
          displayName: row.displayName,
          share: row.share.toString(),
          consumed: consumedSplit[index]!.toString(),
          returned: row.share.minus(consumedSplit[index]!).toString(),
          percent: total.lte(0) ? 0 : Number(row.share.div(total).mul(100).toFixed(2)),
        })),
      };
    });

    return { fundId: fund.id, name: fund.name, boxes };
  },

  /**
   * Cancellation: no consumption. Every member's exact invested quantity goes
   * back to their personal box and the fund becomes permanently read-only.
   */
  async cancel(userId: string, fundId: string, note?: string) {
    await requireOwner(userId, fundId);

    return transaction(async (tx) => {
      const fund = await loadFund(fundId, tx);
      if (fund.ownerId !== userId) throw errors.forbidden();
      assertActive(fund.status as FundStatus);

      for (const box of fund.boxes) {
        const allocations = await FundRepository.listAllocations(box.id, tx);
        for (const allocation of allocations) {
          const share = q(allocation.amount);
          if (share.lte(0)) continue;
          await releaseToPersonal(
            {
              fundId,
              fundBox: box,
              userId: allocation.userId,
              releaseAllocated: share,
              consumed: ZERO,
              returned: share,
              returnType: "FUND_RETURN_FUND_CANCELLED",
              note: note ?? `لغو صندوق ${fund.name}`,
            },
            tx,
          );
        }
      }

      const at = new Date();
      await FundRepository.setStatus(fundId, "CANCELLED", at, tx);
      await FundRepository.logActivity(
        { fundId, actorId: userId, action: "FUND_CANCELLED", meta: { note: note ?? null } },
        tx,
      );
      return { status: "CANCELLED" as const, closedAt: at.toISOString() };
    });
  },

  /**
   * Completion: the owner declares consumption per box, then the remainder is
   * distributed proportionally (default) or manually.
   */
  async complete(
    userId: string,
    fundId: string,
    plan: { boxes: CompletionBoxPlan[]; note?: string },
  ) {
    await requireOwner(userId, fundId);

    return transaction(async (tx) => {
      const fund = await loadFund(fundId, tx);
      if (fund.ownerId !== userId) throw errors.forbidden();
      assertActive(fund.status as FundStatus);

      const plans = new Map(plan.boxes.map((entry) => [entry.fundBoxId, entry]));
      for (const id of plans.keys()) {
        if (!fund.boxes.some((box) => box.id === id)) {
          throw errors.validation("یکی از باکس‌های ارسال‌شده به این صندوق تعلق ندارد.");
        }
      }

      let consumedTotalCount = 0;

      for (const box of fund.boxes) {
        const precision = precisionOf(box.assetCode);
        const allocations = (await FundRepository.listAllocations(box.id, tx)).filter(
          (allocation) => q(allocation.amount).gt(0),
        );
        const shares = allocations.map((allocation) => q(allocation.amount));
        const total = sum(shares);
        if (total.lte(0)) continue;

        const entry = plans.get(box.id);
        const consumed = clampConsumed(entry?.consumed ?? "0", total, box.assetCode);
        if (entry && q(entry.consumed).gt(total)) {
          throw errors.validation(
            `مقدار مصرف‌شده در «${box.name}» از موجودی باکس بیشتر است (حداکثر ${formatQuantity(total, box.assetCode, { withUnit: true })}).`,
          );
        }
        const remainder = total.minus(consumed);
        if (consumed.gt(0)) consumedTotalCount += 1;

        // Default: proportional. Consumption always reduces each member's
        // stake in proportion to what they put in.
        const consumedSplit = proportionalSplit(shares, consumed, precision);
        let returns = shares.map((share, index) => share.minus(consumedSplit[index]!));

        if (entry?.distribution === "MANUAL") {
          returns = manualReturns(entry, allocations, remainder, box, precision);
        }

        const returnedTotal = sum(returns);
        if (!returnedTotal.eq(remainder)) throw errors.internal();

        for (const [index, allocation] of allocations.entries()) {
          const share = shares[index]!;
          const returned = returns[index]!;
          await releaseToPersonal(
            {
              fundId,
              fundBox: box,
              userId: allocation.userId,
              releaseAllocated: share,
              consumed: consumedSplit[index]!,
              returned,
              returnType: "FUND_RETURN_FUND_COMPLETED",
              note: plan.note ?? `تکمیل صندوق ${fund.name}`,
            },
            tx,
          );
        }
      }

      const at = new Date();
      await FundRepository.setStatus(fundId, "COMPLETED", at, tx);
      await FundRepository.logActivity(
        {
          fundId,
          actorId: userId,
          action: "FUND_COMPLETED",
          meta: { boxesWithConsumption: consumedTotalCount, note: plan.note ?? null },
        },
        tx,
      );
      return { status: "COMPLETED" as const, closedAt: at.toISOString() };
    });
  },
};

// ---------------------------------------------------------------------------

function clampConsumed(raw: string, total: Decimal, assetCode: string): Decimal {
  const value = q(raw);
  if (!value.isFinite() || value.lt(0)) {
    throw errors.validation("مقدار مصرف‌شده نمی‌تواند منفی باشد.");
  }
  if (exceedsPrecision(value, assetCode)) {
    throw errors.precision(
      `برای این باکس حداکثر ${precisionOf(assetCode)} رقم اعشار مجاز است.`,
    );
  }
  return Decimal.min(value, total).toDecimalPlaces(precisionOf(assetCode), Decimal.ROUND_DOWN);
}

function manualReturns(
  entry: CompletionBoxPlan,
  allocations: { userId: string }[],
  remainder: Decimal,
  box: { name: string; assetCode: string },
  precision: number,
): Decimal[] {
  const provided = new Map((entry.shares ?? []).map((share) => [share.userId, share.amount]));
  for (const userId of provided.keys()) {
    if (!allocations.some((allocation) => allocation.userId === userId)) {
      throw errors.validation(
        `در «${box.name}» سهمی برای کاربری ثبت شده که در این باکس سهمی ندارد.`,
      );
    }
  }
  const returns = allocations.map((allocation) => {
    const value = q(provided.get(allocation.userId) ?? "0");
    if (!value.isFinite() || value.lt(0)) {
      throw errors.validation(`مقدار تقسیم دستی در «${box.name}» نمی‌تواند منفی باشد.`);
    }
    if (value.decimalPlaces() > precision) {
      throw errors.precision(`برای «${box.name}» حداکثر ${precision} رقم اعشار مجاز است.`);
    }
    return value;
  });
  if (!sum(returns).eq(remainder)) {
    throw errors.validation(
      `جمع تقسیم دستی «${box.name}» باید دقیقاً برابر باقی‌مانده باشد (${formatQuantity(remainder, box.assetCode, { withUnit: true })}).`,
    );
  }
  return returns;
}

/**
 * The single write path for terminal fund payouts.
 *
 *   allocated  -= releaseAllocated   (member's stake leaves the fund)
 *   totalOwned -= releaseAllocated - returned
 *
 * `consumed` is used for the ledger only; when a manual distribution moves
 * quantity between members the difference is recorded as a redistribution entry
 * so history explains every unit.
 */
async function releaseToPersonal(
  input: {
    fundId: string;
    fundBox: { id: string; assetCode: string; color: string; name: string };
    userId: string;
    releaseAllocated: Decimal;
    consumed: Decimal;
    returned: Decimal;
    returnType: "FUND_RETURN_FUND_CANCELLED" | "FUND_RETURN_FUND_COMPLETED";
    note: string;
  },
  tx: Tx,
) {
  const { fundBox, userId, releaseAllocated, consumed, returned } = input;

  const drained = await FundRepository.applyAllocationDelta(
    fundBox.id,
    userId,
    releaseAllocated.neg(),
    tx,
  );
  if (!drained) throw errors.internal();

  const personalBox = await AssetBoxService.ensureBox(userId, fundBox.assetCode, fundBox.color, tx);
  const ownershipDrop = releaseAllocated.minus(returned);
  const applied = await PersonalBoxRepository.applyDelta(
    personalBox.id,
    ownershipDrop.neg(),
    releaseAllocated.neg(),
    tx,
  );
  if (!applied) throw errors.internal();

  if (consumed.gt(0)) {
    await TransactionRepository.record(
      {
        userId,
        personalBoxId: personalBox.id,
        fundId: input.fundId,
        fundBoxId: fundBox.id,
        assetCode: fundBox.assetCode,
        amount: consumed,
        direction: "OUT",
        type: "FUND_CONSUMPTION",
        note: input.note,
      },
      tx,
    );
    await FundRepository.recordFundTransaction(
      {
        fundId: input.fundId,
        userId,
        fundBoxId: fundBox.id,
        assetCode: fundBox.assetCode,
        amount: consumed,
        direction: "OUT",
        type: "FUND_CONSUMPTION",
        note: input.note,
      },
      tx,
    );
  }

  if (returned.gt(0)) {
    await TransactionRepository.record(
      {
        userId,
        personalBoxId: personalBox.id,
        fundId: input.fundId,
        fundBoxId: fundBox.id,
        assetCode: fundBox.assetCode,
        amount: returned,
        direction: "IN",
        type: input.returnType,
        note: input.note,
      },
      tx,
    );
    await FundRepository.recordFundTransaction(
      {
        fundId: input.fundId,
        userId,
        fundBoxId: fundBox.id,
        assetCode: fundBox.assetCode,
        amount: returned,
        direction: "OUT",
        type: input.returnType,
        note: input.note,
      },
      tx,
    );
  }

  // Manual distribution can hand a member more (or less) than their own
  // leftover. Record that ownership transfer explicitly.
  const expected = releaseAllocated.minus(consumed);
  const transferred = returned.minus(expected);
  if (!transferred.isZero()) {
    await FundRepository.recordFundTransaction(
      {
        fundId: input.fundId,
        userId,
        fundBoxId: fundBox.id,
        assetCode: fundBox.assetCode,
        amount: transferred.abs(),
        direction: transferred.gt(0) ? "IN" : "OUT",
        type: "FUND_REDISTRIBUTION",
        note: input.note,
      },
      tx,
    );
  }
}

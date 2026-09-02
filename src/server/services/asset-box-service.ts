import { IRR_CODE, SEED_ASSETS, assetTypeOf } from "@/lib/assets";
import { Prisma } from "@prisma/client";
import { available, isZero, q } from "@/lib/quantity";
import { prisma, transaction, type Tx } from "../db/prisma";
import { errors } from "../errors";
import { AssetCatalogRepository } from "../repositories/asset-catalog-repository";
import { PersonalBoxRepository } from "../repositories/personal-box-repository";

export interface BoxView {
  id: string;
  name: string;
  assetCode: string;
  assetType: string;
  color: string;
  sortOrder: number;
  totalOwned: string;
  allocated: string;
  available: string;
  createdAt: string;
}

/**
 * AssetBoxService — creation, metadata edits, ordering, deletion rules.
 * Box creation on demand is also used by fund withdrawals (spec §28).
 */
export const AssetBoxService = {
  /** New user / new fund gets ONLY a Toman box (spec §7). */
  async createDefaultBox(userId: string, db: Tx = prisma) {
    const existing = await PersonalBoxRepository.findByAsset(userId, IRR_CODE, db);
    if (existing) return existing;
    const definition = SEED_ASSETS[0]!;
    return PersonalBoxRepository.create(
      {
        userId,
        name: definition.labelFa,
        assetType: definition.assetType,
        assetCode: IRR_CODE,
        color: definition.defaultColor,
        sortOrder: 0, // Toman always first (spec §19)
      },
      db,
    );
  },

  async list(userId: string): Promise<BoxView[]> {
    const boxes = await PersonalBoxRepository.listByUser(userId);
    return boxes.map(toView);
  },

  async create(userId: string, input: { assetCode: string; name?: string; color: string }) {
    const catalogEntry = await AssetCatalogRepository.find(input.assetCode);
    if (!catalogEntry || !catalogEntry.enabled) {
      throw errors.validation("این دارایی در حال حاضر پشتیبانی نمی‌شود.");
    }
    const duplicate = await PersonalBoxRepository.findByAsset(userId, input.assetCode);
    if (duplicate) throw errors.conflict("برای این دارایی قبلاً یک باکس ساخته‌ای.");

    try {
      return await transaction(async (tx) => {
        const sortOrder = (await PersonalBoxRepository.maxSortOrder(userId, tx)) + 1;
        const box = await PersonalBoxRepository.create(
          {
            userId,
            name: input.name?.trim() || catalogEntry.labelFa,
            assetType: catalogEntry.assetType,
            assetCode: input.assetCode,
            color: input.color,
            sortOrder,
          },
          tx,
        );
        await logActivity(userId, "BOX_CREATED", box.id, { assetCode: box.assetCode }, tx);
        return toView(box);
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw errors.conflict("برای این دارایی قبلاً یک باکس ساخته‌ای.");
      }
      throw error;
    }
  },

  /** Asset type/code are immutable after creation (spec §9). */
  async updateMeta(userId: string, boxId: string, input: { name?: string; color?: string }) {
    const box = await ownedBox(userId, boxId);
    const updated = await PersonalBoxRepository.updateMeta(box.id, input);
    if (input.name && input.name !== box.name) {
      await logActivity(userId, "BOX_RENAMED", box.id, { from: box.name, to: input.name });
    }
    if (input.color && input.color !== box.color) {
      await logActivity(userId, "BOX_COLOR_CHANGED", box.id, { to: input.color });
    }
    return toView(updated);
  },

  /** Deletable only when totalOwned = 0 AND allocated = 0 (spec §20). */
  async remove(userId: string, boxId: string) {
    const box = await ownedBox(userId, boxId);
    if (!isZero(box.totalOwned) || !isZero(box.allocated)) {
      throw errors.conflict("این باکس خالی نیست و نمی‌توان حذفش کرد.");
    }
    await transaction(async (tx) => {
      // History rows keep their record via SetNull; the ledger stays intact.
      await PersonalBoxRepository.delete(box.id, tx);
    });
    await logActivity(userId, "BOX_DELETED", box.id, { assetCode: box.assetCode });
  },

  async reorder(userId: string, orderedIds: string[]) {
    const boxes = await PersonalBoxRepository.listByUser(userId);
    const owned = new Set(boxes.map((box) => box.id));
    if (orderedIds.some((id) => !owned.has(id))) throw errors.forbidden();

    await transaction(async (tx) => {
      // Toman keeps position 0 regardless of the requested order (spec §19).
      let index = 1;
      for (const id of orderedIds) {
        const box = boxes.find((candidate) => candidate.id === id)!;
        await PersonalBoxRepository.updateSortOrder(
          id,
          box.assetCode === IRR_CODE ? 0 : index++,
          tx,
        );
      }
    });
  },

  /** Used by fund withdrawals when the member has no matching personal box. */
  async ensureBox(userId: string, assetCode: string, color: string | undefined, db: Tx) {
    const existing = await PersonalBoxRepository.findByAsset(userId, assetCode, db);
    if (existing) return existing;
    const catalogEntry = await AssetCatalogRepository.find(assetCode, db);
    const sortOrder = (await PersonalBoxRepository.maxSortOrder(userId, db)) + 1;
    return PersonalBoxRepository.create(
      {
        userId,
        name: catalogEntry?.labelFa ?? assetCode,
        assetType: catalogEntry?.assetType ?? assetTypeOf(assetCode),
        assetCode,
        color:
          color ??
          SEED_ASSETS.find((asset) => asset.assetCode === assetCode)?.defaultColor ??
          "#5A6A8A",
        sortOrder,
      },
      db,
    );
  },
};

export async function ownedBox(userId: string, boxId: string, db: Tx = prisma) {
  const box = await PersonalBoxRepository.findById(boxId, db);
  if (!box) throw errors.notFound("این باکس دارایی پیدا نشد.");
  // Ownership is verified server-side on every access.
  if (box.userId !== userId) throw errors.forbidden();
  return box;
}

export function toView(box: {
  id: string;
  name: string;
  assetCode: string;
  assetType: string;
  color: string;
  sortOrder: number;
  totalOwned: unknown;
  allocated: unknown;
  createdAt: Date;
}): BoxView {
  const total = q(box.totalOwned as string);
  const allocated = q(box.allocated as string);
  return {
    id: box.id,
    name: box.name,
    assetCode: box.assetCode,
    assetType: box.assetType,
    color: box.color,
    sortOrder: box.sortOrder,
    totalOwned: total.toString(),
    allocated: allocated.toString(),
    available: available(total, allocated).toString(),
    createdAt: box.createdAt.toISOString(),
  };
}

export async function logActivity(
  userId: string,
  action: string,
  subject?: string,
  meta?: Record<string, unknown>,
  db: Tx = prisma,
) {
  await db.auditLog.create({
    data: {
      userId,
      action,
      subject: subject ?? null,
      meta: meta ? JSON.stringify(meta) : null,
    },
  });
}

import { Prisma } from "@prisma/client";
import { prisma, type Tx } from "../db/prisma";
import type { Decimal } from "@/lib/quantity";

export const PersonalBoxRepository = {
  listByUser(userId: string, db: Tx = prisma) {
    return db.personalBox.findMany({
      where: { userId },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });
  },

  findById(id: string, db: Tx = prisma) {
    return db.personalBox.findUnique({ where: { id } });
  },

  findByAsset(userId: string, assetCode: string, db: Tx = prisma) {
    return db.personalBox.findUnique({ where: { userId_assetCode: { userId, assetCode } } });
  },

  create(
    input: {
      userId: string;
      name: string;
      assetType: string;
      assetCode: string;
      color: string;
      sortOrder: number;
    },
    db: Tx = prisma,
  ) {
    return db.personalBox.create({ data: input });
  },

  /** Only name and color are mutable (spec §9). */
  updateMeta(id: string, data: { name?: string; color?: string }, db: Tx = prisma) {
    return db.personalBox.update({ where: { id }, data });
  },

  updateSortOrder(id: string, sortOrder: number, db: Tx = prisma) {
    return db.personalBox.update({ where: { id }, data: { sortOrder } });
  },

  delete(id: string, db: Tx = prisma) {
    return db.personalBox.delete({ where: { id } });
  },

  async maxSortOrder(userId: string, db: Tx = prisma): Promise<number> {
    const result = await db.personalBox.aggregate({
      where: { userId },
      _max: { sortOrder: true },
    });
    return result._max.sortOrder ?? 0;
  },

  /**
   * Atomic balance mutation. `totalDelta` and `allocatedDelta` are applied in a
   * single UPDATE guarded by a WHERE clause that enforces the invariants:
   *   totalOwned >= 0, allocated >= 0, allocated <= totalOwned
   * A zero rowcount means the operation would have violated an invariant, so
   * callers throw and the surrounding transaction rolls back.
   */
  async applyDelta(
    id: string,
    totalDelta: Decimal,
    allocatedDelta: Decimal,
    db: Tx = prisma,
  ): Promise<boolean> {
    const total = totalDelta.toString();
    const allocated = allocatedDelta.toString();
    const affected = await db.$executeRaw(
      Prisma.sql`
        UPDATE PersonalBox
        SET totalOwned = totalOwned + CAST(${total} AS DECIMAL),
            allocated  = allocated  + CAST(${allocated} AS DECIMAL),
            updatedAt  = ${new Date()}
        WHERE id = ${id}
          AND totalOwned + CAST(${total} AS DECIMAL) >= 0
          AND allocated  + CAST(${allocated} AS DECIMAL) >= 0
          AND allocated  + CAST(${allocated} AS DECIMAL)
              <= totalOwned + CAST(${total} AS DECIMAL)
      `,
    );
    return affected === 1;
  },
};

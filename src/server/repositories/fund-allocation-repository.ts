import { prisma, type Tx } from "../db/prisma";

/**
 * Read access to per-member fund shares. Fund holdings are ALWAYS attributable
 * to a member — there is no anonymous fund-box balance (spec §25).
 */
export const FundAllocationRepository = {
  listByUser(userId: string, db: Tx = prisma) {
    return db.fundAllocation.findMany({
      where: { userId, amount: { gt: 0 } },
      include: {
        fund: { select: { id: true, name: true, color: true, status: true } },
        fundBox: { select: { id: true, name: true, color: true, assetCode: true } },
      },
    });
  },

  find(fundBoxId: string, userId: string, db: Tx = prisma) {
    return db.fundAllocation.findUnique({ where: { fundBoxId_userId: { fundBoxId, userId } } });
  },

  listByFundBox(fundBoxId: string, db: Tx = prisma) {
    return db.fundAllocation.findMany({
      where: { fundBoxId },
      include: { user: { select: { id: true, username: true, firstName: true, lastName: true } } },
    });
  },

  /** Sum of a user's allocations per asset, used to cross-check PersonalBox.allocated. */
  async totalsByAsset(userId: string, db: Tx = prisma) {
    const rows = await db.fundAllocation.groupBy({
      by: ["assetCode"],
      where: { userId },
      _sum: { amount: true },
    });
    return new Map(rows.map((row) => [row.assetCode, row._sum.amount?.toString() ?? "0"]));
  },
};

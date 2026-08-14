import { Prisma } from "@prisma/client";
import { prisma, type Tx } from "../db/prisma";
import type { Decimal } from "@/lib/quantity";

/**
 * The only place Prisma is called for funds. No business rule lives here — see
 * FundService / FundLifecycleService.
 */
export const FundRepository = {
  listForUser(userId: string, db: Tx = prisma) {
    return db.fund.findMany({
      where: { members: { some: { userId, status: "ACTIVE" } } },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      include: {
        boxes: { orderBy: [{ sortOrder: "asc" }] },
        allocations: true,
        members: { where: { status: "ACTIVE" }, select: { id: true } },
      },
    });
  },

  findById(fundId: string, db: Tx = prisma) {
    return db.fund.findUnique({
      where: { id: fundId },
      include: {
        boxes: { orderBy: [{ sortOrder: "asc" }] },
        allocations: {
          include: {
            user: { select: { id: true, username: true, firstName: true, lastName: true } },
          },
        },
        members: {
          where: { status: "ACTIVE" },
          include: {
            user: { select: { id: true, username: true, firstName: true, lastName: true } },
          },
        },
        owner: { select: { id: true, username: true, firstName: true, lastName: true } },
      },
    });
  },

  create(
    input: {
      name: string;
      description?: string | null;
      color: string;
      ownerId: string;
      targetAmount?: string | null;
      targetAssetCode?: string | null;
    },
    db: Tx = prisma,
  ) {
    const hasTarget = Boolean(input.targetAmount && input.targetAssetCode);
    return db.fund.create({
      data: {
        name: input.name,
        description: input.description ?? null,
        color: input.color,
        ownerId: input.ownerId,
        targetEnabled: hasTarget,
        targetAmount: hasTarget ? input.targetAmount : null,
        targetAssetCode: hasTarget ? input.targetAssetCode : null,
      },
    });
  },

  addMember(input: { fundId: string; userId: string; role: "OWNER" | "MEMBER" }, db: Tx = prisma) {
    return db.fundMember.create({
      data: { fundId: input.fundId, userId: input.userId, role: input.role },
    });
  },

  findActiveMember(fundId: string, userId: string, db: Tx = prisma) {
    return db.fundMember.findFirst({ where: { fundId, userId, status: "ACTIVE" } });
  },

  createBox(
    input: {
      fundId: string;
      assetType: string;
      assetCode: string;
      name: string;
      color: string;
      sortOrder: number;
    },
    db: Tx = prisma,
  ) {
    return db.fundBox.create({ data: input });
  },

  findBox(fundBoxId: string, db: Tx = prisma) {
    return db.fundBox.findUnique({ where: { id: fundBoxId } });
  },

  findBoxByAsset(fundId: string, assetCode: string, db: Tx = prisma) {
    return db.fundBox.findUnique({ where: { fundId_assetCode: { fundId, assetCode } } });
  },

  async maxBoxSortOrder(fundId: string, db: Tx = prisma): Promise<number> {
    const result = await db.fundBox.aggregate({ where: { fundId }, _max: { sortOrder: true } });
    return result._max.sortOrder ?? 0;
  },

  listAllocations(fundBoxId: string, db: Tx = prisma) {
    return db.fundAllocation.findMany({
      where: { fundBoxId },
      orderBy: { createdAt: "asc" },
      include: {
        user: { select: { id: true, username: true, firstName: true, lastName: true } },
      },
    });
  },

  findAllocation(fundBoxId: string, userId: string, db: Tx = prisma) {
    return db.fundAllocation.findUnique({ where: { fundBoxId_userId: { fundBoxId, userId } } });
  },

  /**
   * Atomic allocation mutation, guarded exactly like PersonalBoxRepository:
   * the resulting amount can never go negative. A zero rowcount means the
   * operation would have broken the invariant, so callers roll back.
   */
  async applyAllocationDelta(
    fundBoxId: string,
    userId: string,
    delta: Decimal,
    db: Tx = prisma,
  ): Promise<boolean> {
    const value = delta.toString();
    const affected = await db.$executeRaw(
      Prisma.sql`
        UPDATE FundAllocation
        SET amount    = amount + CAST(${value} AS DECIMAL),
            updatedAt = ${new Date()}
        WHERE fundBoxId = ${fundBoxId}
          AND userId = ${userId}
          AND amount + CAST(${value} AS DECIMAL) >= 0
      `,
    );
    return affected === 1;
  },

  createAllocation(
    input: { fundId: string; fundBoxId: string; userId: string; assetCode: string },
    db: Tx = prisma,
  ) {
    return db.fundAllocation.create({ data: { ...input, amount: "0" } });
  },

  recordFundTransaction(
    input: {
      fundId: string;
      userId: string;
      fundBoxId: string | null;
      assetCode: string;
      amount: Decimal;
      direction: "IN" | "OUT";
      type: string;
      note?: string | null;
    },
    db: Tx = prisma,
  ) {
    return db.fundTransaction.create({
      data: {
        fundId: input.fundId,
        userId: input.userId,
        fundBoxId: input.fundBoxId,
        assetCode: input.assetCode,
        amount: input.amount.toString(),
        direction: input.direction,
        type: input.type,
        note: input.note ?? null,
      },
    });
  },

  logActivity(
    input: { fundId: string; actorId: string | null; action: string; meta?: unknown },
    db: Tx = prisma,
  ) {
    return db.fundActivity.create({
      data: {
        fundId: input.fundId,
        actorId: input.actorId,
        action: input.action,
        meta: input.meta === undefined ? null : JSON.stringify(input.meta),
      },
    });
  },

  setStatus(fundId: string, status: "CANCELLED" | "COMPLETED", at: Date, db: Tx = prisma) {
    return db.fund.update({
      where: { id: fundId },
      data: {
        status,
        closedAt: at,
        ...(status === "CANCELLED" ? { cancelledAt: at } : { completedAt: at }),
      },
    });
  },

  fundTransactions(fundId: string, take: number, db: Tx = prisma) {
    return db.fundTransaction.findMany({
      where: { fundId },
      orderBy: { createdAt: "desc" },
      take,
      include: { user: { select: { id: true, username: true, firstName: true } } },
    });
  },
};

import { prisma, type Tx } from "../db/prisma";
import type { Decimal } from "@/lib/quantity";

export type TransactionType =
  | "DEPOSIT"
  | "WITHDRAWAL"
  | "FUND_CONTRIBUTION"
  | "FUND_WITHDRAWAL"
  | "FUND_CONSUMPTION"
  | "FUND_REDISTRIBUTION"
  | "FUND_RETURN_FUND_CANCELLED"
  | "FUND_RETURN_FUND_COMPLETED"
  | "FUND_RETURN_MEMBER_LEFT"
  | "FUND_RETURN_MEMBER_REMOVED"
  | "FUND_RETURN_FUND_CLOSED";

export interface HistoryFilter {
  userId: string;
  assetCode?: string;
  type?: TransactionType;
  from?: Date;
  to?: Date;
  page: number;
  pageSize: number;
}

/** Append-only ledger. There is deliberately no update or delete here (§3 rule 5). */
export const TransactionRepository = {
  record(
    input: {
      userId: string;
      personalBoxId: string | null;
      fundId?: string | null;
      fundBoxId?: string | null;
      assetCode: string;
      amount: Decimal;
      direction: "IN" | "OUT";
      type: TransactionType;
      note?: string | null;
    },
    db: Tx = prisma,
  ) {
    return db.personalTransaction.create({
      data: {
        userId: input.userId,
        personalBoxId: input.personalBoxId,
        fundId: input.fundId ?? null,
        fundBoxId: input.fundBoxId ?? null,
        assetCode: input.assetCode,
        amount: input.amount.toString(),
        direction: input.direction,
        type: input.type,
        note: input.note ?? null,
      },
    });
  },

  async page(filter: HistoryFilter, db: Tx = prisma) {
    const where = {
      userId: filter.userId,
      ...(filter.assetCode ? { assetCode: filter.assetCode } : {}),
      ...(filter.type ? { type: filter.type } : {}),
      ...(filter.from || filter.to
        ? {
            createdAt: {
              ...(filter.from ? { gte: filter.from } : {}),
              ...(filter.to ? { lte: filter.to } : {}),
            },
          }
        : {}),
    };

    // Bounded query only — history is never loaded in full (spec §35, §101).
    const [items, total] = await Promise.all([
      db.personalTransaction.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (filter.page - 1) * filter.pageSize,
        take: filter.pageSize,
        include: {
          personalBox: { select: { name: true, color: true } },
          fund: { select: { id: true, name: true } },
          user: { select: { id: true, username: true, firstName: true, lastName: true } },
        },
      }),
      db.personalTransaction.count({ where }),
    ]);

    return { items, total, page: filter.page, pageSize: filter.pageSize };
  },

  async activityPage(
    input: { userId: string; page: number; pageSize: number },
    db: Tx = prisma,
  ) {
    const where = { userId: input.userId };
    const [items, total] = await Promise.all([
      db.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize,
      }),
      db.auditLog.count({ where }),
    ]);
    return { items, total, page: input.page, pageSize: input.pageSize };
  },
};

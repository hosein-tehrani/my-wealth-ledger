import { handle } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import {
  TransactionRepository,
  type TransactionType,
} from "@/server/repositories/transaction-repository";
import { historyQuerySchema } from "@/server/validation/schemas";

/** Server-side paginated financial history. Never unbounded (spec §35). */
export async function GET(request: Request) {
  return handle(async () => {
    const user = await requireUser();
    const url = new URL(request.url);
    const query = historyQuerySchema.parse(Object.fromEntries(url.searchParams));

    const result = await TransactionRepository.page({
      userId: user.id,
      page: query.page,
      pageSize: query.pageSize,
      ...(query.assetCode ? { assetCode: query.assetCode } : {}),
      ...(query.type ? { type: query.type as TransactionType } : {}),
      ...(query.from ? { from: query.from } : {}),
      ...(query.to ? { to: query.to } : {}),
    });

    return {
      page: result.page,
      pageSize: result.pageSize,
      total: result.total,
      hasMore: result.page * result.pageSize < result.total,
      items: result.items.map((item) => ({
        id: item.id,
        assetCode: item.assetCode,
        // Original asset quantity only — no converted value (spec §14).
        amount: item.amount.toString(),
        direction: item.direction,
        type: item.type,
        note: item.note,
        boxName: item.personalBox?.name ?? null,
        boxColor: item.personalBox?.color ?? null,
        fundId: item.fund?.id ?? null,
        fundName: item.fund?.name ?? null,
        actorName: item.user
          ? [item.user.firstName, item.user.lastName].filter(Boolean).join(" ") ||
            item.user.username
          : null,
        createdAt: item.createdAt.toISOString(),
      })),
    };
  });
}

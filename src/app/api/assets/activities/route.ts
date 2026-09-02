import { handle } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { TransactionRepository } from "@/server/repositories/transaction-repository";
import { historyQuerySchema } from "@/server/validation/schemas";

/** Non-financial activity history (spec §14 tab 2). */
export async function GET(request: Request) {
  return handle(async () => {
    const user = await requireUser();
    const url = new URL(request.url);
    const query = historyQuerySchema.pick({ page: true, pageSize: true }).parse(
      Object.fromEntries(url.searchParams),
    );
    const result = await TransactionRepository.activityPage({
      userId: user.id,
      page: query.page,
      pageSize: query.pageSize,
    });

    return {
      page: result.page,
      pageSize: result.pageSize,
      total: result.total,
      hasMore: result.page * result.pageSize < result.total,
      items: result.items.map((item) => ({
        id: item.id,
        action: item.action,
        meta: item.meta ? (JSON.parse(item.meta) as Record<string, unknown>) : null,
        createdAt: item.createdAt.toISOString(),
      })),
    };
  });
}

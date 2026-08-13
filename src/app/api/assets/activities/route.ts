import { handle } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";

/** Non-financial activity history (spec §14 tab 2). */
export async function GET(request: Request) {
  return handle(async () => {
    const user = await requireUser();
    const url = new URL(request.url);
    const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
    const pageSize = 20;

    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.auditLog.count({ where: { userId: user.id } }),
    ]);

    return {
      page,
      pageSize,
      total,
      hasMore: page * pageSize < total,
      items: items.map((item) => ({
        id: item.id,
        action: item.action,
        meta: item.meta ? (JSON.parse(item.meta) as Record<string, unknown>) : null,
        createdAt: item.createdAt.toISOString(),
      })),
    };
  });
}

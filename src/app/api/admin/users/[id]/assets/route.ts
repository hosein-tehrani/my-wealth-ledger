import { handle } from "@/server/http";
import { requireAdmin } from "@/server/auth/session";
import { AdminService } from "@/server/services/admin-service";

type Params = { params: Promise<{ id: string }> };

/** Read-only portfolio of another user. Admin-only (spec §100). */
export async function GET(request: Request, { params }: Params) {
  return handle(async () => {
    await requireAdmin();
    const { id } = await params;
    const currency = new URL(request.url).searchParams.get("currency") ?? undefined;
    return AdminService.userAssets(id, currency ?? undefined);
  });
}

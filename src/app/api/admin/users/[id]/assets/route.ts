import { handle } from "@/server/http";
import { requireAdmin } from "@/server/auth/session";
import { AdminService } from "@/server/services/admin-service";
import { valuationQuerySchema } from "@/server/validation/schemas";

type Params = { params: Promise<{ id: string }> };

/** Read-only portfolio of another user. Admin-only (spec §100). */
export async function GET(request: Request, { params }: Params) {
  return handle(async () => {
    await requireAdmin();
    const { id } = await params;
    const { currency } = valuationQuerySchema.parse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    return AdminService.userAssets(id, currency);
  });
}

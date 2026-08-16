import { assertSameOrigin, handle } from "@/server/http";
import { requireAdmin } from "@/server/auth/session";
import { AdminService } from "@/server/services/admin-service";
import { updateUserSchema } from "@/server/validation/admin-schemas";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  return handle(async () => {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { id } = await params;
    const input = updateUserSchema.parse(await request.json());
    return AdminService.updateUser(admin.id, id, input);
  });
}

import { assertSameOrigin, handle } from "@/server/http";
import { requireAdmin } from "@/server/auth/session";
import { AdminService } from "@/server/services/admin-service";
import { createUserSchema } from "@/server/validation/admin-schemas";

export async function GET(request: Request) {
  return handle(async () => {
    await requireAdmin();
    const term = new URL(request.url).searchParams.get("q") ?? undefined;
    return AdminService.listUsers(term ?? undefined);
  });
}

export async function POST(request: Request) {
  return handle(async () => {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const input = createUserSchema.parse(await request.json());
    return AdminService.createUser(admin.id, input);
  });
}

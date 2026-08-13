import { assertSameOrigin, handle } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { UserService } from "@/server/services/user-service";
import { profileSchema } from "@/server/validation/schemas";

export async function GET() {
  return handle(async () => {
    const user = await requireUser();
    return UserService.profile(user.id);
  });
}

export async function PATCH(request: Request) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireUser();
    const input = profileSchema.parse(await request.json());
    return UserService.updateProfile(user.id, input);
  });
}

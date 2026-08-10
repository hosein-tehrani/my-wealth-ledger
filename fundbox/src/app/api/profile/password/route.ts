import { assertSameOrigin, clientIp, handle } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { createSession } from "@/server/auth/session";
import { AuthService } from "@/server/services/auth-service";
import { changePasswordSchema } from "@/server/validation/schemas";

export async function POST(request: Request) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireUser();
    const input = changePasswordSchema.parse(await request.json());
    await AuthService.changePassword(user.id, input.currentPassword, input.newPassword);
    // All sessions were revoked; issue a fresh one for this device.
    await createSession(user.id, {
      userAgent: request.headers.get("user-agent") ?? undefined,
      ip: clientIp(request),
    });
    return { changed: true };
  });
}

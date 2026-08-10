import { assertSameOrigin, handle } from "@/server/http";
import { AuthService } from "@/server/services/auth-service";

export async function POST(request: Request) {
  return handle(async () => {
    assertSameOrigin(request);
    await AuthService.logout();
    return { ok: true };
  });
}

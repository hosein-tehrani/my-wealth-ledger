import { NextResponse } from "next/server";
import { assertSameOrigin, clientIp, handle } from "@/server/http";
import { loginSchema } from "@/server/validation/schemas";
import { AuthService } from "@/server/services/auth-service";

export async function POST(request: Request) {
  return handle(async () => {
    assertSameOrigin(request);
    const input = loginSchema.parse(await request.json());
    return AuthService.login(input, {
      userAgent: request.headers.get("user-agent") ?? undefined,
      ip: clientIp(request),
    });
  });
}

export function GET() {
  return NextResponse.json({ ok: false, error: { code: "NOT_FOUND" } }, { status: 405 });
}

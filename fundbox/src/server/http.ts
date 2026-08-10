import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError, errors } from "./errors";

/**
 * Uniform route-handler wrapper. Guarantees that no stack trace, SQL error, or
 * provider secret ever reaches the client (spec §91).
 */
export async function handle<T>(fn: () => Promise<T>): Promise<NextResponse> {
  try {
    const data = await fn();
    return NextResponse.json({ ok: true, data });
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json(
        { ok: false, error: { code: error.code, message: error.userMessage } },
        { status: error.status },
      );
    }
    if (error instanceof ZodError) {
      const first = error.issues[0];
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "VALIDATION",
            message: first?.message ?? "اطلاعات وارد‌شده معتبر نیست.",
            field: first?.path.join("."),
          },
        },
        { status: 422 },
      );
    }
    // Log server-side only, never returned.
    console.error("[fundbox] unhandled error", error);
    const fallback = errors.internal();
    return NextResponse.json(
      { ok: false, error: { code: fallback.code, message: fallback.userMessage } },
      { status: 500 },
    );
  }
}

export function clientIp(request: Request): string | undefined {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() ?? undefined;
}

/**
 * Basic CSRF defence for cookie-authenticated mutations: same-origin check.
 * Combined with SameSite=Lax cookies this blocks cross-site form posts.
 */
export function assertSameOrigin(request: Request): void {
  const origin = request.headers.get("origin");
  if (!origin) return; // same-origin fetches may omit Origin
  const host = request.headers.get("host");
  if (!host) throw errors.forbidden("درخواست نامعتبر است.");
  try {
    if (new URL(origin).host !== host) throw new Error("cross-origin");
  } catch {
    throw errors.forbidden("درخواست نامعتبر است.");
  }
}

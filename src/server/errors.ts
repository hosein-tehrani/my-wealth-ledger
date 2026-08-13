/**
 * Domain errors. Route handlers map these to Persian, human-readable responses.
 * Internal details (stack traces, SQL, provider messages) never reach clients.
 */

export type ErrorCode =
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION"
  | "CONFLICT"
  | "INSUFFICIENT_FUNDS"
  | "PRECISION"
  | "RATE_LIMITED"
  | "PRICE_UNAVAILABLE"
  | "INTERNAL";

const STATUS: Record<ErrorCode, number> = {
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  VALIDATION: 422,
  CONFLICT: 409,
  INSUFFICIENT_FUNDS: 422,
  PRECISION: 422,
  RATE_LIMITED: 429,
  PRICE_UNAVAILABLE: 503,
  INTERNAL: 500,
};

export class AppError extends Error {
  constructor(
    readonly code: ErrorCode,
    /** Persian, user-facing message. */
    readonly userMessage: string,
    readonly details?: Record<string, unknown>,
  ) {
    super(userMessage);
    this.name = "AppError";
  }

  get status(): number {
    return STATUS[this.code];
  }
}

export const errors = {
  unauthenticated: () => new AppError("UNAUTHENTICATED", "برای ادامه باید وارد حساب خود شوی."),
  forbidden: (message = "اجازه انجام این کار را نداری.") => new AppError("FORBIDDEN", message),
  notFound: (message = "موردی که دنبالش هستی پیدا نشد.") => new AppError("NOT_FOUND", message),
  validation: (message: string, details?: Record<string, unknown>) =>
    new AppError("VALIDATION", message, details),
  conflict: (message: string) => new AppError("CONFLICT", message),
  insufficient: (message = "موجودی قابل استفاده کافی نیست.") =>
    new AppError("INSUFFICIENT_FUNDS", message),
  precision: (message: string) => new AppError("PRECISION", message),
  rateLimited: () =>
    new AppError("RATE_LIMITED", "تلاش‌های ناموفق زیاد بوده. چند دقیقه بعد دوباره تلاش کن."),
  priceUnavailable: () =>
    new AppError(
      "PRICE_UNAVAILABLE",
      "ارتباط با سرویس قیمت برقرار نشد و قیمت ذخیره‌شده‌ای هم موجود نیست.",
    ),
  internal: () => new AppError("INTERNAL", "خطای غیرمنتظره‌ای رخ داد. دوباره تلاش کن."),
};

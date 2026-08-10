/**
 * Single source of truth for runtime configuration.
 * Changing PRICE_CACHE_TTL_SECONDS here (via env) is the ONLY change needed to
 * alter cache lifetime anywhere in the app.
 */

function req(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined || value === "") {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function int(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const config = {
  isProduction: process.env.NODE_ENV === "production",

  session: {
    secret: req("SESSION_SECRET", "dev-only-insecure-session-secret"),
    cookieName: "fundbox_session",
    /** 3 days, per spec §50. */
    ttlSeconds: 60 * 60 * 24 * 3,
  },

  price: {
    provider: (process.env.PRICE_PROVIDER ?? "servix") as "servix" | "mock",
    cacheTtlSeconds: int("PRICE_CACHE_TTL_SECONDS", 7200),
    gold24kProviderCode: process.env.GOLD_24K_PROVIDER_CODE ?? "GOLD_24K_RLS",
  },

  servix: {
    baseUrl: process.env.SERVIX_BASE_URL ?? "https://servix.cc/api/v1",
    apiKey: process.env.SERVIX_API_KEY ?? "",
  },

  bootstrap: {
    adminUsername: process.env.INITIAL_ADMIN_USERNAME ?? "hossein",
    adminPassword: process.env.INITIAL_ADMIN_PASSWORD ?? "۱۲۳۴",
  },

  auth: {
    maxFailedAttempts: 8,
    attemptWindowSeconds: 15 * 60,
  },
} as const;

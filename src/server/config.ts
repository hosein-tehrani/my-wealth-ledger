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
    /**
     * Servix catalog symbol for 18 karat gold per gram, quoted in Rial.
     * Verified against the provider catalog: the code is GOLD_18_RLS.
     */
    gold18kProviderCode: process.env.GOLD_18K_PROVIDER_CODE ?? "GOLD_18_RLS",
    /**
     * Grams covered by one provider quote. Servix quotes gold per gram, so the
     * default is 1. If a provider ever quotes per mesghal/ounce, set this and
     * the adapter normalizes to "Rial per gram" before anything is stored.
     */
    goldQuoteGrams: process.env.GOLD_18K_QUOTE_GRAMS ?? "1",
  },

  servix: {
    baseUrl: process.env.SERVIX_BASE_URL ?? "https://servix.cc/api/v1",
    apiKey: process.env.SERVIX_API_KEY ?? "",
    timeoutMs: Math.max(1_000, int("SERVIX_TIMEOUT_MS", 15_000)),
    maxRetries: Math.max(0, Math.min(3, int("SERVIX_MAX_RETRIES", 1))),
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

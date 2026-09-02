import { config } from "../config";
import { Decimal, q } from "@/lib/quantity";
import { GOLD_18K_CODE, IRR_CODE } from "@/lib/assets";
import {
  PriceProviderError,
  type PriceProvider,
  type PriceQuote,
  type SupportedAsset,
} from "./price-provider";

/**
 * Servix adapter — the ONLY file allowed to know Servix exists.
 *
 * Servix `_RLS` symbols are Rial-based, which matches our canonical unit, so no
 * scaling is applied here. Toman display division happens in the UI layer.
 */

interface ServixAsset {
  code?: string;
  name?: string;
  slug?: string;
  labelEn?: string;
  labelFa?: string;
  value?: number | string;
  quoteUnit?: string;
  businessTime?: string;
}

interface ServixErrorPayload {
  code?: unknown;
  error?: { code?: unknown } | unknown;
}

const PROVIDER_NAME = "servix";

export class ServixPriceProvider implements PriceProvider {
  readonly name = PROVIDER_NAME;

  constructor(
    private readonly apiKey = config.servix.apiKey,
    private readonly baseUrl = config.servix.baseUrl,
  ) {}

  /** Domain code -> provider symbol. Gold mapping is configurable (spec §66). */
  providerCodeFor(assetCode: string): string {
    if (assetCode === GOLD_18K_CODE) return config.price.gold18kProviderCode;
    if (assetCode === IRR_CODE) {
      throw new PriceProviderError("IRR is the valuation unit and is not quoted");
    }
    return `${assetCode}_RLS`;
  }

  private domainCodeFor(providerCode: string): string {
    if (providerCode === config.price.gold18kProviderCode) return GOLD_18K_CODE;
    return providerCode.replace(/_RLS$/i, "").toUpperCase();
  }

  private async request<T>(path: string): Promise<T> {
    if (!this.apiKey) {
      throw new PriceProviderError("Price provider credentials are not configured");
    }

    for (let attempt = 0; attempt <= config.servix.maxRetries; attempt += 1) {
      let response: Response;
      try {
        response = await fetch(`${this.baseUrl}${path}`, {
          method: "GET",
          headers: { "X-API-Key": this.apiKey, Accept: "application/json" },
          // Fundbox owns caching in SQLite; never rely on fetch caching.
          cache: "no-store",
          signal: AbortSignal.timeout(config.servix.timeoutMs),
        });
      } catch (cause) {
        if (attempt < config.servix.maxRetries) {
          await this.retryDelay(attempt);
          continue;
        }
        throw new PriceProviderError("Price provider is unreachable", cause, {
          code: "NETWORK_ERROR",
          retryable: true,
        });
      }

      if (!response.ok) {
        const code = await this.readErrorCode(response);
        const retryable = response.status === 408 || response.status >= 500;
        if (retryable && attempt < config.servix.maxRetries) {
          await this.retryDelay(attempt);
          continue;
        }
        throw new PriceProviderError(this.errorMessage(response.status, code), undefined, {
          status: response.status,
          code,
          retryable,
        });
      }

      try {
        return (await response.json()) as T;
      } catch (cause) {
        throw new PriceProviderError("Price provider returned malformed data", cause, {
          status: response.status,
          code: "MALFORMED_RESPONSE",
          retryable: false,
        });
      }
    }

    // The loop always returns or throws. This keeps TypeScript exhaustive.
    throw new PriceProviderError("Price provider request failed");
  }

  private retryDelay(attempt: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, 250 * 2 ** attempt));
  }

  private async readErrorCode(response: Response): Promise<string | undefined> {
    try {
      const payload = (await response.json()) as ServixErrorPayload;
      const nested =
        payload.error && typeof payload.error === "object"
          ? (payload.error as { code?: unknown }).code
          : undefined;
      const raw = nested ?? payload.code;
      return typeof raw === "string" && /^[A-Z0-9_]+$/.test(raw) ? raw : undefined;
    } catch {
      return undefined;
    }
  }

  private errorMessage(status: number, code?: string): string {
    if (code === "EMAIL_VERIFICATION_REQUIRED") {
      return "Servix account email verification is required";
    }
    if (status === 401) return "Servix API key is invalid or missing";
    if (status === 429) return "Servix request quota has been exceeded";
    return `Price provider responded with ${status}`;
  }

  private toQuote(raw: ServixAsset, fallbackDomainCode?: string): PriceQuote | null {
    const providerCode = raw.code ?? raw.slug ?? null;
    const rawValue = raw.value;
    if (!providerCode || rawValue === undefined || rawValue === null) return null;
    if (raw.quoteUnit && raw.quoteUnit.toUpperCase() !== "RLS") return null;

    const value = String(rawValue).trim();
    if (!/^\d+(\.\d+)?$/.test(value) || Number(value) <= 0) return null;

    const domainCode = fallbackDomainCode ?? this.domainCodeFor(providerCode);
    // Unit normalization happens in the adapter: the domain always receives
    // "Rial per one domain unit" (gold => Rial per gram).
    const normalized =
      domainCode === GOLD_18K_CODE
        ? q(value).div(q(config.price.goldQuoteGrams)).toFixed(6, Decimal.ROUND_DOWN)
        : value;
    if (q(normalized).lte(0)) return null;

    const businessTime = raw.businessTime ? new Date(raw.businessTime) : null;
    if (!businessTime || Number.isNaN(businessTime.getTime())) return null;

    return {
      assetCode: domainCode,
      providerCode,
      value: normalized,
      unit: "IRR",
      businessTime: businessTime.toISOString(),
      provider: PROVIDER_NAME,
    };
  }

  private unwrap(payload: unknown): ServixAsset[] {
    if (Array.isArray(payload)) return payload as ServixAsset[];
    if (payload && typeof payload === "object") {
      const record = payload as Record<string, unknown>;
      for (const key of ["data", "assets", "result", "items"]) {
        const value = record[key];
        if (Array.isArray(value)) return value as ServixAsset[];
        if (value && typeof value === "object") return [value as ServixAsset];
      }
      return [payload as ServixAsset];
    }
    return [];
  }

  async getLatestPrices(assetCodes?: string[]): Promise<PriceQuote[]> {
    const requested = assetCodes ? [...new Set(assetCodes.map((code) => code.toUpperCase()))] : [];
    const providerCodes = requested.map((code) => this.providerCodeFor(code));
    const query =
      providerCodes.length > 0
        ? `?codes=${providerCodes.map((code) => encodeURIComponent(code)).join(",")}`
        : "";
    const payload = await this.request<unknown>(`/assets${query}`);
    const wanted = assetCodes ? new Set(assetCodes.map((c) => c.toUpperCase())) : null;

    return this.unwrap(payload)
      .map((raw) => this.toQuote(raw))
      .filter((quote): quote is PriceQuote => quote !== null)
      .filter((quote) => !wanted || wanted.has(quote.assetCode));
  }

  async getPrice(assetCode: string): Promise<PriceQuote> {
    const providerCode = this.providerCodeFor(assetCode);
    const payload = await this.request<unknown>(`/assets/${encodeURIComponent(providerCode)}`);
    const quote = this.unwrap(payload)
      .map((raw) => this.toQuote(raw, assetCode))
      .find((item): item is PriceQuote => item !== null);
    if (!quote) throw new PriceProviderError(`No usable quote for ${assetCode}`);
    return quote;
  }

  async getSupportedAssets(): Promise<SupportedAsset[]> {
    // The provider catalog endpoint is the source of truth for symbols; codes
    // are never guessed in application code.
    const payload = await this.request<unknown>("/assets/supported");
    return this.unwrap(payload)
      .map((raw): SupportedAsset | null => {
        const providerCode = raw.code ?? raw.slug;
        if (!providerCode) return null;
        const domain = this.domainCodeFor(providerCode);
        return {
          providerCode,
          labelFa: raw.labelFa ?? raw.name ?? domain,
          labelEn: raw.labelEn ?? raw.name ?? domain,
          assetType:
            providerCode === config.price.gold18kProviderCode
              ? "GOLD"
              : /_RLS$/i.test(providerCode) && domain.length === 3
                ? "FX"
                : "UNKNOWN",
        };
      })
      .filter((item): item is SupportedAsset => item !== null);
  }
}

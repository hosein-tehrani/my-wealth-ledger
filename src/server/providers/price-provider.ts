/**
 * Price provider abstraction (spec §58, §111).
 *
 * Domain/business code depends ONLY on this interface. No Servix-specific
 * field, symbol, or error shape may leak past an adapter.
 */

export type PriceStatus = "FRESH" | "STALE" | "UNAVAILABLE";

export interface PriceQuote {
  /** Domain asset code, e.g. "USD", "GOLD_18K". */
  assetCode: string;
  /** Provider symbol the quote came from (diagnostics only). */
  providerCode: string | null;
  /** Value of one unit of the asset, expressed in `unit`. */
  value: string;
  /** Canonical valuation unit. Always "IRR" in v1. */
  unit: "IRR";
  /** Provider's market timestamp (NOT the HTTP request time). */
  businessTime: string;
  provider: string;
}

export interface SupportedAsset {
  providerCode: string;
  labelFa: string;
  labelEn: string;
  /** Best-effort classification; the domain may override it. */
  assetType: "IRR" | "GOLD" | "FX" | "UNKNOWN";
}

export interface PriceProvider {
  readonly name: string;
  getLatestPrices(assetCodes?: string[]): Promise<PriceQuote[]>;
  getPrice(assetCode: string): Promise<PriceQuote>;
  getSupportedAssets(): Promise<SupportedAsset[]>;
}

/** Thrown by adapters on any upstream failure. Never surfaced raw to users. */
export class PriceProviderError extends Error {
  constructor(
    message: string,
    readonly cause?: unknown,
    readonly details?: {
      status?: number;
      code?: string;
      retryable?: boolean;
    },
  ) {
    super(message);
    this.name = "PriceProviderError";
  }
}

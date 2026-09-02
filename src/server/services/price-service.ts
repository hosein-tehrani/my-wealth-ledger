import { config } from "../config";
import { IRR_CODE } from "@/lib/assets";
import { PriceSnapshotRepository } from "../repositories/price-snapshot-repository";
import { AssetCatalogRepository } from "../repositories/asset-catalog-repository";
import type { PriceProvider, PriceStatus, PriceQuote } from "../providers/price-provider";
import { PriceProviderError } from "../providers/price-provider";
import { MockPriceProvider } from "../providers/mock-price-provider";
import { ServixPriceProvider } from "../providers/servix-price-provider";

/**
 * PriceService — the only place that decides freshness and talks to a provider.
 *
 * Flow (spec §63): request -> SQLite cache -> (stale/missing) -> PriceProvider.
 * Simultaneous refreshes are de-duplicated per asset via an in-process promise
 * map so multiple users cannot trigger duplicate external requests.
 */

export interface ResolvedPrice {
  assetCode: string;
  /**
   * Value of one unit in Rial. "1" for IRR itself.
   * NULL means "price unavailable" — a missing price and a real zero are
   * different states and are never conflated (spec §114).
   */
  valueRial: string | null;
  status: PriceStatus;
  businessTime: string | null;
  fetchedAt: string | null;
  provider: string | null;
}

let providerInstance: PriceProvider | null = null;

/** Business code depends on the interface; only this factory knows the impls. */
export function getPriceProvider(): PriceProvider {
  if (!providerInstance) {
    providerInstance =
      config.price.provider === "mock" ? new MockPriceProvider() : new ServixPriceProvider();
  }
  return providerInstance;
}

/** Test seam. */
export function setPriceProvider(provider: PriceProvider | null) {
  providerInstance = provider;
}

const inflight = new Map<string, Promise<PriceQuote | null>>();

export function isFresh(fetchedAt: Date, now: Date = new Date()): boolean {
  return now.getTime() - fetchedAt.getTime() < config.price.cacheTtlSeconds * 1000;
}

export const PriceService = {
  ttlSeconds: () => config.price.cacheTtlSeconds,

  /** Rial is the valuation unit and is never quoted. */
  rialUnit(): ResolvedPrice {
    return {
      assetCode: IRR_CODE,
      valueRial: "1",
      status: "FRESH",
      businessTime: null,
      fetchedAt: null,
      provider: null,
    };
  },

  async getPrices(assetCodes: string[]): Promise<Map<string, ResolvedPrice>> {
    const result = new Map<string, ResolvedPrice>();
    const quoted = [...new Set(assetCodes)].filter((code) => code !== IRR_CODE);
    if (assetCodes.includes(IRR_CODE)) result.set(IRR_CODE, this.rialUnit());

    const cached = await PriceSnapshotRepository.latestMany(quoted);
    const stale: string[] = [];

    for (const code of quoted) {
      const snapshot = cached.get(code);
      if (snapshot && isFresh(snapshot.fetchedAt)) {
        result.set(code, {
          assetCode: code,
          valueRial: snapshot.value.toString(),
          status: "FRESH",
          businessTime: snapshot.businessTime.toISOString(),
          fetchedAt: snapshot.fetchedAt.toISOString(),
          provider: snapshot.provider,
        });
      } else {
        stale.push(code);
      }
    }

    if (stale.length > 0) {
      const refreshed = await refreshMany(stale);
      for (const code of stale) {
        const quote = refreshed.get(code);
        if (quote) {
          result.set(code, {
            assetCode: code,
            valueRial: quote.value,
            status: "FRESH",
            businessTime: quote.businessTime,
            fetchedAt: new Date().toISOString(),
            provider: quote.provider,
          });
          continue;
        }
        // Provider failed: fall back to the last known price and mark it STALE.
        // Never fabricate a price (spec §114).
        const snapshot = cached.get(code);
        result.set(
          code,
          snapshot
            ? {
                assetCode: code,
                valueRial: snapshot.value.toString(),
                status: "STALE",
                businessTime: snapshot.businessTime.toISOString(),
                fetchedAt: snapshot.fetchedAt.toISOString(),
                provider: snapshot.provider,
              }
            : {
                assetCode: code,
                valueRial: null,
                status: "UNAVAILABLE",
                businessTime: null,
                fetchedAt: null,
                provider: null,
              },
        );
      }
    }

    return result;
  },

  async getPrice(assetCode: string): Promise<ResolvedPrice> {
    const prices = await this.getPrices([assetCode]);
    return (
      prices.get(assetCode) ?? {
        assetCode,
        valueRial: null,
        status: "UNAVAILABLE",
        businessTime: null,
        fetchedAt: null,
        provider: null,
      }
    );
  },

  /** Provider catalog discovery for the admin asset screen (spec §65). */
  async discoverSupportedAssets() {
    const [supported, catalog] = await Promise.all([
      getPriceProvider().getSupportedAssets(),
      AssetCatalogRepository.listAll(),
    ]);
    const known = new Set(catalog.map((entry) => entry.providerCode));
    return supported.map((asset) => ({ ...asset, configured: known.has(asset.providerCode) }));
  },
};

async function refreshMany(assetCodes: string[]): Promise<Map<string, PriceQuote>> {
  const uniqueCodes = [...new Set(assetCodes)];
  const missing = uniqueCodes.filter((code) => !inflight.has(code));

  if (missing.length > 0) {
    const batch = refreshBatch(missing);
    for (const code of missing) {
      const task = batch
        .then((quotes) => quotes.get(code) ?? null)
        .finally(() => inflight.delete(code));
      inflight.set(code, task);
    }
  }

  const results = await Promise.all(uniqueCodes.map((code) => inflight.get(code)!));
  const map = new Map<string, PriceQuote>();
  results.forEach((quote, index) => {
    if (quote) map.set(uniqueCodes[index]!, quote);
  });
  return map;
}

async function refreshBatch(assetCodes: string[]): Promise<Map<string, PriceQuote>> {
  try {
    // Servix supports filtering multiple symbols in one request. This avoids
    // consuming one request/quota unit per dashboard asset.
    const quotes = await getPriceProvider().getLatestPrices(assetCodes);
    if (quotes.length > 0) await PriceSnapshotRepository.saveMany(quotes);
    return new Map(quotes.map((quote) => [quote.assetCode, quote]));
  } catch (error) {
    // Log only safe adapter metadata. Provider bodies and credentials never
    // cross this boundary or reach the browser.
    const detail =
      error instanceof PriceProviderError
        ? ` (${error.details?.code ?? error.details?.status ?? "PROVIDER_ERROR"})`
        : "";
    console.warn(`[fundbox] price refresh failed for ${assetCodes.join(",")}${detail}`);
    return new Map();
  }
}

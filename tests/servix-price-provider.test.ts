import { afterEach, describe, expect, it, vi } from "vitest";
import { PriceProviderError } from "@/server/providers/price-provider";
import { ServixPriceProvider } from "@/server/providers/servix-price-provider";

const BUSINESS_TIME = "2026-08-31T10:30:00.000Z";

describe("Servix price provider", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("fetches several requested assets in one filtered request", async () => {
    const request = vi.fn().mockResolvedValue(
      Response.json({
        assets: [
          { code: "USD_RLS", quoteUnit: "RLS", value: "8900000", businessTime: BUSINESS_TIME },
          { code: "EUR_RLS", quoteUnit: "RLS", value: "9650000", businessTime: BUSINESS_TIME },
          {
            code: "GOLD_18_RLS",
            quoteUnit: "RLS",
            value: "72500000",
            businessTime: BUSINESS_TIME,
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", request);

    const provider = new ServixPriceProvider("secret-test-key", "https://servix.test/api/v1");
    const quotes = await provider.getLatestPrices(["USD", "EUR", "GOLD_18K"]);

    expect(request).toHaveBeenCalledTimes(1);
    const [url, options] = request.mock.calls[0]!;
    expect(url).toBe(
      "https://servix.test/api/v1/assets?codes=USD_RLS,EUR_RLS,GOLD_18_RLS",
    );
    expect(options.headers).toMatchObject({ "X-API-Key": "secret-test-key" });
    expect(quotes.map((quote) => quote.assetCode)).toEqual(["USD", "EUR", "GOLD_18K"]);
  });

  it("parses Servix supported-assets object responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          assets: [
            { code: "USD_RLS", labelFa: "دلار", labelEn: "US Dollar" },
            { code: "GOLD_18_RLS", labelFa: "طلای ۱۸ عیار", labelEn: "18K Gold" },
          ],
        }),
      ),
    );

    const provider = new ServixPriceProvider("secret-test-key", "https://servix.test/api/v1");
    const assets = await provider.getSupportedAssets();

    expect(assets).toEqual([
      expect.objectContaining({ providerCode: "USD_RLS", assetType: "FX" }),
      expect.objectContaining({ providerCode: "GOLD_18_RLS", assetType: "GOLD" }),
    ]);
  });

  it("preserves safe Servix error metadata without exposing its response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json(
          { error: { code: "EMAIL_VERIFICATION_REQUIRED", message: "private provider detail" } },
          { status: 403 },
        ),
      ),
    );

    const provider = new ServixPriceProvider("secret-test-key", "https://servix.test/api/v1");

    try {
      await provider.getPrice("USD");
      expect.fail("Expected Servix request to fail");
    } catch (error) {
      expect(error).toBeInstanceOf(PriceProviderError);
      expect(error).toMatchObject({
        message: "Servix account email verification is required",
        details: { status: 403, code: "EMAIL_VERIFICATION_REQUIRED", retryable: false },
      });
    }
  });
});

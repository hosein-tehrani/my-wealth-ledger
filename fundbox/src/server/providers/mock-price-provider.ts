import { GOLD_18K_CODE } from "@/lib/assets";
import {
  PriceProviderError,
  type PriceProvider,
  type PriceQuote,
  type SupportedAsset,
} from "./price-provider";

/**
 * Deterministic provider for tests and offline development. Demonstrates that
 * the domain is provider-agnostic (spec §58, §113).
 */
const FIXTURES: Record<string, string> = {
  [GOLD_18K_CODE]: "72500000",
  USD: "8900000",
  EUR: "9650000",
  GBP: "11200000",
  CHF: "10150000",
  AED: "2420000",
  CAD: "6300000",
};

export class MockPriceProvider implements PriceProvider {
  readonly name = "mock";

  constructor(
    private readonly fixtures: Record<string, string> = FIXTURES,
    private readonly businessTime: () => Date = () => new Date(),
  ) {}

  private quote(assetCode: string): PriceQuote | null {
    const value = this.fixtures[assetCode];
    if (!value) return null;
    return {
      assetCode,
      providerCode: `${assetCode}_MOCK`,
      value,
      unit: "IRR",
      businessTime: this.businessTime().toISOString(),
      provider: this.name,
    };
  }

  async getLatestPrices(assetCodes?: string[]): Promise<PriceQuote[]> {
    const codes = assetCodes ?? Object.keys(this.fixtures);
    return codes
      .map((code) => this.quote(code))
      .filter((quote): quote is PriceQuote => quote !== null);
  }

  async getPrice(assetCode: string): Promise<PriceQuote> {
    const quote = this.quote(assetCode);
    if (!quote) throw new PriceProviderError(`No mock quote for ${assetCode}`);
    return quote;
  }

  async getSupportedAssets(): Promise<SupportedAsset[]> {
    return Object.keys(this.fixtures).map((code) => ({
      providerCode: `${code}_MOCK`,
      labelFa: code,
      labelEn: code,
      assetType: code === GOLD_18K_CODE ? "GOLD" : "FX",
    }));
  }
}

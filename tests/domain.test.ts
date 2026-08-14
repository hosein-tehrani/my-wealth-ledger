import { describe, expect, it, beforeEach } from "vitest";
import {
  available,
  exceedsPrecision,
  normalizeForAsset,
  rialToToman,
  tomanToRial,
  q,
} from "@/lib/quantity";
import { ValuationService } from "@/server/services/valuation-service";
import { MockPriceProvider } from "@/server/providers/mock-price-provider";
import { isFresh, setPriceProvider } from "@/server/services/price-service";

/** Pure domain tests — no database required (spec §103). */

describe("balance formula", () => {
  it("derives available as totalOwned - allocated", () => {
    expect(available("20.5000", "7.0000").toString()).toBe("13.5");
  });

  it("keeps totalOwned unchanged when investing", () => {
    const total = q("20");
    const allocated = q("7");
    expect(total.toString()).toBe("20");
    expect(available(total, allocated).toString()).toBe("13");
  });
});

describe("precision rules", () => {
  it("allows 4 decimals for gold and rejects more", () => {
    expect(exceedsPrecision("2.3575", "GOLD_18K")).toBe(false);
    expect(exceedsPrecision("2.35755", "GOLD_18K")).toBe(true);
  });

  it("allows 2 decimals for FX and none for Rial", () => {
    expect(exceedsPrecision("500.00", "USD")).toBe(false);
    expect(exceedsPrecision("500.001", "USD")).toBe(true);
    expect(exceedsPrecision("20000000.5", "IRR")).toBe(true);
  });

  it("truncates rather than rounds up", () => {
    expect(normalizeForAsset("2.99999", "GOLD_18K").toString()).toBe("2.9999");
  });
});

describe("Rial / Toman conversion", () => {
  it("uses a factor of exactly 10", () => {
    expect(tomanToRial("20000000").toString()).toBe("200000000");
    expect(rialToToman("200000000").toString()).toBe("20000000");
  });
});

describe("price cache TTL", () => {
  it("treats a snapshot inside the TTL window as fresh", () => {
    expect(isFresh(new Date(Date.now() - 60_000))).toBe(true);
  });

  it("treats a snapshot older than the TTL as not fresh", () => {
    expect(isFresh(new Date(Date.now() - 3 * 60 * 60 * 1000))).toBe(false);
  });
});

describe("valuation via the provider abstraction", () => {
  beforeEach(() => {
    setPriceProvider(new MockPriceProvider());
  });

  it("converts asset -> Rial -> asset", async () => {
    // 1 USD = 8,900,000 Rial; 1 EUR = 9,650,000 Rial
    const result = await ValuationService.convert("100", "USD", "EUR");
    expect(result.valuationStatus).not.toBe("UNAVAILABLE");
    expect(Number(result.convertedValue)).toBeCloseTo(92.22, 1);
  });

  it("reports UNAVAILABLE instead of fabricating a price", async () => {
    setPriceProvider(new MockPriceProvider({}));
    const result = await ValuationService.toRial("1", "SEK");
    expect(result.valuationStatus).toBe("UNAVAILABLE");
    // Unavailable prices must never be fabricated as a number.
    expect(result.convertedValue).toBeNull();
  });
});

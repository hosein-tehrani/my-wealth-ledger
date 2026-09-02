import { afterAll, describe, expect, it, beforeEach } from "vitest";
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
import { cleanNumericValue, formatNumericInput } from "@/lib/formatting/number-input";
import { formatTransactionDescription } from "@/lib/formatting/transaction";
import { SEED_ASSETS } from "@/lib/assets";
import { prisma } from "@/server/db/prisma";

/** Pure domain tests — no database required (spec §103). */

afterAll(async () => {
  await prisma.$disconnect();
});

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

describe("formatted financial input", () => {
  it("groups values for display and sends a clean decimal string", () => {
    expect(formatNumericInput("۱۰۰۰۰۰۰۰٫۵۰")).toBe("10,000,000.50");
    expect(cleanNumericValue("۱۰٬۰۰۰٬۰۰۰٫۵۰")).toBe("10000000.50");
    expect(formatNumericInput("12.5000")).toBe("12.5000");
  });
});

describe("asset catalog", () => {
  it("contains one 18K gold instrument per gram and no legacy gold code", () => {
    const gold = SEED_ASSETS.filter((asset) => asset.assetType === "GOLD");
    expect(gold).toHaveLength(1);
    expect(gold[0]?.assetCode).toBe("GOLD_18K");
    expect(SEED_ASSETS.some((asset) => asset.assetCode.includes("24"))).toBe(false);
  });
});

describe("localized transaction history", () => {
  it("renders a natural Persian contribution sentence without the enum", () => {
    const text = formatTransactionDescription({
      type: "FUND_CONTRIBUTION",
      amount: "500",
      assetCode: "EUR",
      actorName: "حسین",
      boxName: "یورو",
      fundName: "مهاجرت",
    });
    expect(text).toContain("حسین");
    expect(text).toContain("صندوق «مهاجرت»");
    expect(text).not.toContain("FUND_CONTRIBUTION");
  });

  it("never exposes an unknown technical transaction type", () => {
    const text = formatTransactionDescription({
      type: "INTERNAL_UNKNOWN_ENUM",
      amount: "1",
      assetCode: "USD",
    });
    expect(text).not.toContain("INTERNAL_UNKNOWN_ENUM");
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

  it("values mixed IRR, gold, USD and EUR holdings in EUR", async () => {
    const result = await ValuationService.valuePortfolio(
      [
        { assetCode: "IRR", total: "9650000", allocated: "0" },
        { assetCode: "GOLD_18K", total: "1", allocated: "0" },
        { assetCode: "USD", total: "1", allocated: "0" },
        { assetCode: "EUR", total: "1", allocated: "0" },
      ],
      "EUR",
    );
    expect(result.valuationStatus).not.toBe("UNAVAILABLE");
    expect(Number(result.totalDisplay)).toBeCloseTo(10.43, 2);
  });
});

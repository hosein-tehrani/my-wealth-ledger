import { IRR_CODE, precisionOf } from "@/lib/assets";
import { Decimal, q } from "@/lib/quantity";
import type { PriceStatus } from "../providers/price-provider";
import { PriceService, type ResolvedPrice } from "./price-service";

/**
 * ValuationService — converts quantities between assets via the canonical Rial
 * unit (spec §67). Completely provider-independent.
 *
 *   Asset A -> Rial -> Asset B
 */

export interface ValuationResult {
  convertedValue: string;
  targetAssetCode: string;
  sourcePriceTimestamp: string | null;
  valuationStatus: PriceStatus;
}

function worstStatus(statuses: PriceStatus[]): PriceStatus {
  if (statuses.includes("UNAVAILABLE")) return "UNAVAILABLE";
  if (statuses.includes("STALE")) return "STALE";
  return "FRESH";
}

function oldestTimestamp(prices: ResolvedPrice[]): string | null {
  const stamps = prices
    .map((price) => price.businessTime)
    .filter((value): value is string => Boolean(value))
    .sort();
  return stamps[0] ?? null;
}

export const ValuationService = {
  /** Quantity of `assetCode` expressed in Rial. */
  async toRial(amount: Decimal | string, assetCode: string): Promise<ValuationResult> {
    const price = await PriceService.getPrice(assetCode);
    if (price.status === "UNAVAILABLE") {
      return {
        convertedValue: "0",
        targetAssetCode: IRR_CODE,
        sourcePriceTimestamp: null,
        valuationStatus: "UNAVAILABLE",
      };
    }
    return {
      convertedValue: q(amount).mul(price.valueRial).toFixed(0, Decimal.ROUND_DOWN),
      targetAssetCode: IRR_CODE,
      sourcePriceTimestamp: price.businessTime,
      valuationStatus: price.status,
    };
  },

  /** Convert a Rial amount into any target asset (display-only conversion). */
  async fromRial(rialAmount: Decimal | string, targetAssetCode: string): Promise<ValuationResult> {
    if (targetAssetCode === IRR_CODE) {
      return {
        convertedValue: q(rialAmount).toFixed(0, Decimal.ROUND_DOWN),
        targetAssetCode: IRR_CODE,
        sourcePriceTimestamp: null,
        valuationStatus: "FRESH",
      };
    }
    const price = await PriceService.getPrice(targetAssetCode);
    if (price.status === "UNAVAILABLE" || q(price.valueRial).lte(0)) {
      return {
        convertedValue: "0",
        targetAssetCode,
        sourcePriceTimestamp: null,
        valuationStatus: "UNAVAILABLE",
      };
    }
    return {
      convertedValue: q(rialAmount)
        .div(price.valueRial)
        .toFixed(precisionOf(targetAssetCode), Decimal.ROUND_DOWN),
      targetAssetCode,
      sourcePriceTimestamp: price.businessTime,
      valuationStatus: price.status,
    };
  },

  /** Asset A -> Rial -> Asset B in one call. */
  async convert(
    amount: Decimal | string,
    fromAssetCode: string,
    toAssetCode: string,
  ): Promise<ValuationResult> {
    const prices = await PriceService.getPrices([fromAssetCode, toAssetCode]);
    const source = prices.get(fromAssetCode)!;
    const target = prices.get(toAssetCode)!;
    const status = worstStatus([source.status, target.status]);

    if (status === "UNAVAILABLE" || q(target.valueRial).lte(0)) {
      return {
        convertedValue: "0",
        targetAssetCode: toAssetCode,
        sourcePriceTimestamp: null,
        valuationStatus: "UNAVAILABLE",
      };
    }

    const rial = q(amount).mul(source.valueRial);
    return {
      convertedValue: rial.div(target.valueRial).toFixed(precisionOf(toAssetCode), Decimal.ROUND_DOWN),
      targetAssetCode: toAssetCode,
      sourcePriceTimestamp: oldestTimestamp([source, target]),
      valuationStatus: status,
    };
  },

  /**
   * Values a set of holdings. Percentages are always computed from Rial values,
   * so the selected display currency never changes them (spec §17).
   */
  async valuePortfolio(
    holdings: { assetCode: string; total: string; allocated: string }[],
    displayAssetCode: string,
  ) {
    const codes = [...new Set([...holdings.map((h) => h.assetCode), displayAssetCode, IRR_CODE])];
    const prices = await PriceService.getPrices(codes);

    let totalRial = q(0);
    let allocatedRial = q(0);
    const statuses: PriceStatus[] = [];

    const lines = holdings.map((holding) => {
      const price = prices.get(holding.assetCode) ?? {
        valueRial: "0",
        status: "UNAVAILABLE" as PriceStatus,
        businessTime: null,
      };
      statuses.push(price.status);
      const rial = q(holding.total).mul(price.valueRial);
      const allocRial = q(holding.allocated).mul(price.valueRial);
      totalRial = totalRial.plus(rial);
      allocatedRial = allocatedRial.plus(allocRial);
      return {
        assetCode: holding.assetCode,
        valueRial: rial.toFixed(0, Decimal.ROUND_DOWN),
        allocatedValueRial: allocRial.toFixed(0, Decimal.ROUND_DOWN),
        priceStatus: price.status,
        priceBusinessTime: price.businessTime,
      };
    });

    const displayPrice = prices.get(displayAssetCode);
    const divisor = displayAssetCode === IRR_CODE ? q(1) : q(displayPrice?.valueRial ?? 0);
    const decimals = displayAssetCode === IRR_CODE ? 0 : precisionOf(displayAssetCode);
    const toDisplay = (rial: Decimal) =>
      divisor.lte(0) ? "0" : rial.div(divisor).toFixed(decimals, Decimal.ROUND_DOWN);

    const percentages = lines.map((line) => ({
      assetCode: line.assetCode,
      percent: totalRial.lte(0) ? 0 : Number(q(line.valueRial).div(totalRial).mul(100).toFixed(2)),
    }));

    return {
      displayAssetCode,
      totalRial: totalRial.toFixed(0, Decimal.ROUND_DOWN),
      allocatedRial: allocatedRial.toFixed(0, Decimal.ROUND_DOWN),
      availableRial: totalRial.minus(allocatedRial).toFixed(0, Decimal.ROUND_DOWN),
      totalDisplay: toDisplay(totalRial),
      allocatedDisplay: toDisplay(allocatedRial),
      availableDisplay: toDisplay(totalRial.minus(allocatedRial)),
      lines,
      percentages,
      valuationStatus: worstStatus(statuses.length ? statuses : ["FRESH"]),
      oldestPriceTime: oldestTimestamp(
        [...prices.values()].filter((price) => price.businessTime !== null),
      ),
    };
  },
};

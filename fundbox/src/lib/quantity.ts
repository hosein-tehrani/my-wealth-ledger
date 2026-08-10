import { Decimal } from "decimal.js";
import { precisionOf } from "./assets";

/**
 * Safe quantity arithmetic. NEVER use JS numbers for financial quantities.
 * All helpers take/return Decimal or decimal-safe strings.
 */

Decimal.set({ precision: 40, rounding: Decimal.ROUND_DOWN });

export type QuantityInput = string | number | Decimal | { toString(): string };

export function q(value: QuantityInput): Decimal {
  return new Decimal(value.toString());
}

export const ZERO = new Decimal(0);

/** 1 Toman = 10 Rial. Canonical storage is Rial. */
export const RIAL_PER_TOMAN = new Decimal(10);

export function tomanToRial(toman: QuantityInput): Decimal {
  return q(toman).mul(RIAL_PER_TOMAN);
}

export function rialToToman(rial: QuantityInput): Decimal {
  return q(rial).div(RIAL_PER_TOMAN);
}

/** available = totalOwned - allocated. The core business formula (spec §2). */
export function available(totalOwned: QuantityInput, allocated: QuantityInput): Decimal {
  return q(totalOwned).minus(q(allocated));
}

export function isPositive(value: QuantityInput): boolean {
  return q(value).gt(ZERO);
}

export function isZero(value: QuantityInput): boolean {
  return q(value).isZero();
}

/** Truncates (never rounds up) to the asset's allowed precision. */
export function normalizeForAsset(value: QuantityInput, assetCode: string): Decimal {
  return q(value).toDecimalPlaces(precisionOf(assetCode), Decimal.ROUND_DOWN);
}

/** True when the input carries more decimals than the asset allows. */
export function exceedsPrecision(value: QuantityInput, assetCode: string): boolean {
  const decimal = q(value);
  return decimal.decimalPlaces() > precisionOf(assetCode);
}

export { Decimal };

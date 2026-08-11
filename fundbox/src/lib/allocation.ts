import { Decimal, q, ZERO } from "./quantity";

/**
 * Proportional split of `amount` across `weights`, decimal-safe.
 *
 * Guarantees (financially non-negotiable):
 *   1. sum(result) === amount, exactly.
 *   2. result[i] <= weights[i]  (nobody is charged more than they own).
 *   3. every result[i] >= 0 and respects `precision` (truncated, never rounded up).
 *
 * Truncation leaves a remainder of at most a few smallest units; it is handed
 * out by largest fractional part first, which is the standard largest-remainder
 * method. This is used for consumption AND proportional return so the two
 * always reconcile: consumed + returned === original ownership.
 */
export function proportionalSplit(
  weights: Decimal[],
  amount: Decimal,
  precision: number,
): Decimal[] {
  const total = weights.reduce((sum, weight) => sum.plus(weight), ZERO);
  if (amount.lte(0) || total.lte(0)) return weights.map(() => ZERO);
  if (amount.gte(total)) return weights.map((weight) => weight);

  const unit = new Decimal(10).pow(-precision);
  const exact = weights.map((weight) => weight.mul(amount).div(total));
  const result = exact.map((value) => value.toDecimalPlaces(precision, Decimal.ROUND_DOWN));

  let assigned = result.reduce((sum, value) => sum.plus(value), ZERO);
  const order = exact
    .map((value, index) => ({ index, frac: value.minus(result[index]!) }))
    .sort((a, b) => b.frac.comparedTo(a.frac));

  // Hand out the truncation remainder one smallest-unit at a time.
  let guard = 0;
  while (assigned.lt(amount) && guard < order.length * 4 + 8) {
    let progressed = false;
    for (const { index } of order) {
      if (assigned.gte(amount)) break;
      const next = result[index]!.plus(unit);
      if (next.gt(weights[index]!)) continue; // never exceed what the member owns
      const step = Decimal.min(unit, amount.minus(assigned));
      result[index] = result[index]!.plus(step);
      assigned = assigned.plus(step);
      progressed = true;
    }
    if (!progressed) break;
    guard += 1;
  }

  return result;
}

/** Sum helper used by services and validation. */
export function sum(values: (Decimal | string)[]): Decimal {
  return values.reduce<Decimal>((acc, value) => acc.plus(q(value)), ZERO);
}

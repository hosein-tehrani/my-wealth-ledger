import { Decimal, q, rialToToman } from "./../quantity";
import { IRR_CODE, assetTypeOf, precisionOf } from "./../assets";

/** Persian digits are used everywhere in the UI (spec §96). */
const FA_LOCALE = "fa-IR";

export type IrrDenomination = "RIAL" | "TOMAN";

export function formatQuantity(
  value: string | number | Decimal,
  assetCode: string,
  opts: { denomination?: IrrDenomination; withUnit?: boolean } = {},
): string {
  const denomination = opts.denomination ?? "TOMAN";
  const type = assetTypeOf(assetCode);

  let amount = q(value);
  let decimals = precisionOf(assetCode);

  if (assetCode === IRR_CODE && denomination === "TOMAN") {
    amount = rialToToman(amount);
    decimals = 0;
  }

  const text = new Intl.NumberFormat(FA_LOCALE, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    useGrouping: true,
  }).format(Number(amount.toFixed(decimals)));

  if (!opts.withUnit) return text;
  return `${text} ${unitLabel(assetCode, denomination, type)}`;
}

export function unitLabel(
  assetCode: string,
  denomination: IrrDenomination = "TOMAN",
  type = assetTypeOf(assetCode),
): string {
  if (type === "IRR") return denomination === "TOMAN" ? "تومان" : "ریال";
  if (type === "GOLD") return "گرم";
  return assetCode;
}

/** Percentages for charts / target progress. */
export function formatPercent(value: number, fractionDigits = 1): string {
  return new Intl.NumberFormat(FA_LOCALE, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value);
}

export function formatCount(value: number): string {
  return new Intl.NumberFormat(FA_LOCALE).format(value);
}

/** Human "۲ ساعت و ۳۷ دقیقه قبل" style age used by the stale-price warning. */
export function formatAgeFa(fromIso: string | Date, now: Date = new Date()): string {
  const from = typeof fromIso === "string" ? new Date(fromIso) : fromIso;
  const totalMinutes = Math.max(0, Math.floor((now.getTime() - from.getTime()) / 60000));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  const parts: string[] = [];
  if (days > 0) parts.push(`${formatCount(days)} روز`);
  if (hours > 0) parts.push(`${formatCount(hours)} ساعت`);
  if (minutes > 0 && days === 0) parts.push(`${formatCount(minutes)} دقیقه`);
  if (parts.length === 0) return "همین لحظه";
  return `${parts.join(" و ")} قبل`;
}

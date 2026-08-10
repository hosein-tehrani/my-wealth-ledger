/**
 * Asset domain model. Provider-independent.
 *
 * Canonical Iranian currency is RIAL. Toman is a display denomination only
 * (1 Toman = 10 Rial). There is no separate Toman balance anywhere.
 */

export type AssetType = "IRR" | "GOLD" | "FX";

export const IRR_CODE = "IRR";
export const GOLD_24K_CODE = "GOLD_24K";

/** Decimal places allowed per asset type (spec §3, §96). */
export const PRECISION: Record<AssetType, number> = {
  IRR: 0,
  GOLD: 4,
  FX: 2,
};

export interface AssetDefinition {
  assetCode: string;
  assetType: AssetType;
  labelFa: string;
  labelEn: string;
  /** Provider symbol; overridable via AssetCatalog rows / env for gold. */
  providerCode: string | null;
  precision: number;
  isPopular: boolean;
  displayOrder: number;
  defaultColor: string;
}

/**
 * Seed catalog. The system is NOT hardcoded to these: admins may enable any
 * asset the configured price provider exposes (spec §6, §65).
 */
export const SEED_ASSETS: AssetDefinition[] = [
  {
    assetCode: IRR_CODE,
    assetType: "IRR",
    labelFa: "تومان",
    labelEn: "Toman",
    providerCode: null, // valuation unit itself
    precision: 0,
    isPopular: true,
    displayOrder: 0,
    defaultColor: "#4FC3A1",
  },
  {
    assetCode: GOLD_24K_CODE,
    assetType: "GOLD",
    labelFa: "طلای ۲۴ عیار",
    labelEn: "24K Gold",
    providerCode: null, // resolved from config.price.gold24kProviderCode
    precision: 4,
    isPopular: true,
    displayOrder: 1,
    defaultColor: "#F4B740",
  },
  fx("USD", "دلار آمریکا", "US Dollar", 2, "#3B9E5F"),
  fx("EUR", "یورو", "Euro", 3, "#3E6FD9"),
  fx("GBP", "پوند انگلیس", "British Pound", 4, "#6C5BD4"),
  fx("CHF", "فرانک سوئیس", "Swiss Franc", 5, "#D9534F"),
  fx("AED", "درهم امارات", "UAE Dirham", 6, "#2FA8A0"),
  fx("CAD", "دلار کانادا", "Canadian Dollar", 7, "#E0644B"),
  fx("TRY", "لیر ترکیه", "Turkish Lira", 8, "#C0392B"),
  fx("AUD", "دلار استرالیا", "Australian Dollar", 9, "#2E86AB"),
  fx("JPY", "ین ژاپن", "Japanese Yen", 10, "#B85C8A"),
  fx("CNY", "یوان چین", "Chinese Yuan", 11, "#D4A017"),
];

function fx(
  code: string,
  labelFa: string,
  labelEn: string,
  order: number,
  color: string,
): AssetDefinition {
  return {
    assetCode: code,
    assetType: "FX",
    labelFa,
    labelEn,
    providerCode: `${code}_RLS`,
    precision: 2,
    isPopular: order <= 10,
    displayOrder: order,
    defaultColor: color,
  };
}

export function assetTypeOf(assetCode: string): AssetType {
  if (assetCode === IRR_CODE) return "IRR";
  if (assetCode.startsWith("GOLD")) return "GOLD";
  return "FX";
}

export function precisionOf(assetCode: string): number {
  return PRECISION[assetTypeOf(assetCode)];
}

/** Curated palette for boxes/funds (spec §86). */
export const COLOR_PALETTE = [
  "#F4B740",
  "#4FC3A1",
  "#3E6FD9",
  "#7C6BF2",
  "#E0644B",
  "#D9534F",
  "#2FA8A0",
  "#B85C8A",
  "#6C5BD4",
  "#3B9E5F",
  "#D4A017",
  "#5A6A8A",
] as const;

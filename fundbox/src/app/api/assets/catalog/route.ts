import { handle } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { AssetCatalogRepository } from "@/server/repositories/asset-catalog-repository";
import { SEED_ASSETS } from "@/lib/assets";

/** Enabled asset catalog for the "add asset" sheet. */
export async function GET() {
  return handle(async () => {
    await requireUser();
    const catalog = await AssetCatalogRepository.listEnabled();
    const colorByCode = new Map(SEED_ASSETS.map((asset) => [asset.assetCode, asset.defaultColor]));
    return catalog.map((entry) => ({
      assetCode: entry.assetCode,
      assetType: entry.assetType,
      labelFa: entry.labelFa,
      labelEn: entry.labelEn,
      precision: entry.precision,
      isPopular: entry.isPopular,
      displayOrder: entry.displayOrder,
      defaultColor: colorByCode.get(entry.assetCode) ?? "#5A6A8A",
    }));
  });
}

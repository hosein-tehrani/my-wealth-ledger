import { handle } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { PriceService } from "@/server/services/price-service";
import { AssetCatalogRepository } from "@/server/repositories/asset-catalog-repository";

/**
 * The browser talks ONLY to Fundbox. Provider credentials never leave the
 * server (spec §60).
 */
export async function GET(request: Request) {
  return handle(async () => {
    await requireUser();
    const url = new URL(request.url);
    const requested = url.searchParams.get("codes");

    const codes = requested
      ? requested
          .split(",")
          .map((code) => code.trim().toUpperCase())
          .filter(Boolean)
      : (await AssetCatalogRepository.listEnabled()).map((entry) => entry.assetCode);

    const prices = await PriceService.getPrices(codes);
    return {
      ttlSeconds: PriceService.ttlSeconds(),
      prices: [...prices.values()],
    };
  });
}

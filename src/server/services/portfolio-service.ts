import { IRR_CODE } from "@/lib/assets";
import { AssetBoxService } from "./asset-box-service";
import { ValuationService } from "./valuation-service";
import { FundAllocationRepository } from "../repositories/fund-allocation-repository";

/**
 * PortfolioService — assembles the dashboard read model in one round trip:
 * KPIs, box cards, and donut-chart segments (spec §15, §16, §17).
 */
export const PortfolioService = {
  async dashboard(userId: string, displayAssetCode = IRR_CODE) {
    const boxes = await AssetBoxService.list(userId);

    const valuation = await ValuationService.valuePortfolio(
      boxes.map((box) => ({
        assetCode: box.assetCode,
        total: box.totalOwned,
        allocated: box.allocated,
      })),
      displayAssetCode,
    );

    const valueByAsset = new Map(valuation.lines.map((line) => [line.assetCode, line]));
    const percentByAsset = new Map(valuation.percentages.map((p) => [p.assetCode, p.percent]));

    const cards = boxes.map((box) => {
      const line = valueByAsset.get(box.assetCode);
      return {
        ...box,
        valueRial: line?.valueRial ?? null,
        allocatedValueRial: line?.allocatedValueRial ?? null,
        priceStatus: line?.priceStatus ?? "UNAVAILABLE",
        priceBusinessTime: line?.priceBusinessTime ?? null,
        percent: percentByAsset.get(box.assetCode) ?? 0,
      };
    });

    // Fund shares are attributable per member; a member only ever sees theirs.
    const allocations = await FundAllocationRepository.listByUser(userId);

    return {
      displayAssetCode,
      kpis: {
        totalRial: valuation.totalRial,
        availableRial: valuation.availableRial,
        investedRial: valuation.allocatedRial,
        totalDisplay: valuation.totalDisplay,
        availableDisplay: valuation.availableDisplay,
        investedDisplay: valuation.allocatedDisplay,
      },
      valuationStatus: valuation.valuationStatus,
      oldestPriceTime: valuation.oldestPriceTime,
      boxes: cards,
      chart: cards
        .filter((card) => card.valueRial !== null && Number(card.valueRial) > 0)
        .map((card) => ({
          assetCode: card.assetCode,
          name: card.name,
          color: card.color,
          percent: card.percent,
          valueRial: card.valueRial as string,
        })),
      fundShares: allocations.map((allocation) => ({
        fundId: allocation.fund.id,
        fundName: allocation.fund.name,
        fundColor: allocation.fund.color,
        assetCode: allocation.assetCode,
        amount: allocation.amount.toString(),
      })),
    };
  },
};

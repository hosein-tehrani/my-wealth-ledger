import { prisma, type Tx } from "../db/prisma";
import type { PriceQuote } from "../providers/price-provider";

export const PriceSnapshotRepository = {
  /** Newest snapshot per asset code. */
  latest(assetCode: string, db: Tx = prisma) {
    return db.priceSnapshot.findFirst({
      where: { assetCode, status: "OK" },
      orderBy: { fetchedAt: "desc" },
    });
  },

  async latestMany(assetCodes: string[], db: Tx = prisma) {
    if (assetCodes.length === 0) return new Map<string, Awaited<ReturnType<typeof this.latest>>>();
    const rows = await db.priceSnapshot.findMany({
      where: { assetCode: { in: assetCodes }, status: "OK" },
      orderBy: { fetchedAt: "desc" },
    });
    const map = new Map<string, (typeof rows)[number]>();
    for (const row of rows) {
      if (!map.has(row.assetCode)) map.set(row.assetCode, row);
    }
    return map;
  },

  save(quote: PriceQuote, db: Tx = prisma) {
    return db.priceSnapshot.create({
      data: {
        assetCode: quote.assetCode,
        provider: quote.provider,
        providerCode: quote.providerCode,
        value: quote.value,
        unit: quote.unit,
        status: "OK",
        businessTime: new Date(quote.businessTime),
      },
    });
  },

  saveMany(quotes: PriceQuote[], db: Tx = prisma) {
    return db.priceSnapshot.createMany({
      data: quotes.map((quote) => ({
        assetCode: quote.assetCode,
        provider: quote.provider,
        providerCode: quote.providerCode,
        value: quote.value,
        unit: quote.unit,
        status: "OK",
        businessTime: new Date(quote.businessTime),
      })),
    });
  },
};

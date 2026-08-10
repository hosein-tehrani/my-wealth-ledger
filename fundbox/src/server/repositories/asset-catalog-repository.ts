import { prisma, type Tx } from "../db/prisma";
import { SEED_ASSETS, type AssetType } from "@/lib/assets";

export const AssetCatalogRepository = {
  listEnabled(db: Tx = prisma) {
    return db.assetCatalog.findMany({
      where: { enabled: true },
      orderBy: [{ displayOrder: "asc" }, { assetCode: "asc" }],
    });
  },

  listAll(db: Tx = prisma) {
    return db.assetCatalog.findMany({ orderBy: [{ displayOrder: "asc" }] });
  },

  find(assetCode: string, db: Tx = prisma) {
    return db.assetCatalog.findUnique({ where: { assetCode } });
  },

  setEnabled(assetCode: string, enabled: boolean, db: Tx = prisma) {
    return db.assetCatalog.update({ where: { assetCode }, data: { enabled } });
  },

  /** Idempotent catalog sync used by the seed. */
  async ensureSeeded(db: Tx = prisma) {
    for (const asset of SEED_ASSETS) {
      await db.assetCatalog.upsert({
        where: { assetCode: asset.assetCode },
        create: {
          assetCode: asset.assetCode,
          assetType: asset.assetType satisfies AssetType,
          providerCode: asset.providerCode,
          labelFa: asset.labelFa,
          labelEn: asset.labelEn,
          precision: asset.precision,
          isPopular: asset.isPopular,
          displayOrder: asset.displayOrder,
          enabled: true,
        },
        update: {
          labelFa: asset.labelFa,
          labelEn: asset.labelEn,
          precision: asset.precision,
          displayOrder: asset.displayOrder,
        },
      });
    }
  },
};

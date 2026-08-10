import { PrismaClient } from "@prisma/client";
import { hash } from "@node-rs/argon2";
import { SEED_ASSETS } from "../src/lib/assets";

/**
 * Idempotent seed (spec §52, §104).
 *  - syncs the asset catalog
 *  - creates the initial ADMIN only when NO users exist
 *  - hashes the password; never prints or logs it
 *  - never overwrites or duplicates existing users
 */

const prisma = new PrismaClient();

async function main() {
  await prisma.$executeRawUnsafe("PRAGMA foreign_keys = ON;");

  for (const asset of SEED_ASSETS) {
    await prisma.assetCatalog.upsert({
      where: { assetCode: asset.assetCode },
      create: {
        assetCode: asset.assetCode,
        assetType: asset.assetType,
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
  console.log(`[seed] asset catalog synced (${SEED_ASSETS.length} assets)`);

  const userCount = await prisma.user.count();
  if (userCount > 0) {
    console.log("[seed] users already exist — admin bootstrap skipped");
    return;
  }

  const username = process.env.INITIAL_ADMIN_USERNAME ?? "hossein";
  const password = process.env.INITIAL_ADMIN_PASSWORD ?? "۱۲۳۴";

  const admin = await prisma.user.create({
    data: {
      username,
      usernameNorm: username.trim().toLowerCase(),
      passwordHash: await hash(password, { memoryCost: 19_456, timeCost: 2, parallelism: 1 }),
      role: "ADMIN",
      mustChangePassword: true,
      preference: { create: {} },
      boxes: {
        // A brand-new user gets exactly ONE box: Toman (spec §7).
        create: {
          name: "تومان",
          assetType: "IRR",
          assetCode: "IRR",
          color: "#4FC3A1",
          sortOrder: 0,
        },
      },
    },
  });

  // Deliberately does NOT log the password value.
  console.log(`[seed] initial admin created: ${admin.username} (change the password after login)`);
}

main()
  .catch((error) => {
    console.error("[seed] failed", error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

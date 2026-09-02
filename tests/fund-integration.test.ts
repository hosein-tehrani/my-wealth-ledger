import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/server/db/prisma";
import { AssetCatalogRepository } from "@/server/repositories/asset-catalog-repository";
import { AssetBoxService } from "@/server/services/asset-box-service";
import { FundService } from "@/server/services/fund-service";
import { TransactionService } from "@/server/services/transaction-service";
import { MockPriceProvider } from "@/server/providers/mock-price-provider";
import { setPriceProvider } from "@/server/services/price-service";

describe.sequential("fund box and contribution invariants", () => {
  let userId = "";

  beforeEach(async () => {
    await AssetCatalogRepository.ensureSeeded();
    setPriceProvider(new MockPriceProvider());
    const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const user = await prisma.user.create({
      data: {
        username: `test-${suffix}`,
        usernameNorm: `test-${suffix}`,
        passwordHash: "test-only",
        preference: { create: {} },
      },
    });
    userId = user.id;
    await AssetBoxService.createDefaultBox(userId);
  });

  afterEach(async () => {
    if (!userId) return;
    await prisma.fund.deleteMany({ where: { ownerId: userId } });
    await prisma.user.deleteMany({ where: { id: userId } });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("rejects duplicate personal and fund boxes", async () => {
    await AssetBoxService.create(userId, {
      assetCode: "EUR",
      color: "#3E6FD9",
    });
    await expect(
      AssetBoxService.create(userId, { assetCode: "EUR", color: "#3E6FD9" }),
    ).rejects.toMatchObject({ code: "CONFLICT" });

    const created = await FundService.create(userId, {
      name: "سفر اروپا",
      color: "#7C6BF2",
    });
    await FundService.addBox(userId, created.id, { assetCode: "EUR" });
    await expect(
      FundService.addBox(userId, created.id, { assetCode: "EUR" }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("creates a missing fund box atomically and inherits the personal colour", async () => {
    const personal = await AssetBoxService.create(userId, {
      assetCode: "USD",
      color: "#3B9E5F",
    });
    await TransactionService.deposit(userId, personal.id, "100");
    const fund = await FundService.create(userId, {
      name: "هدف دلاری",
      color: "#7C6BF2",
      targetAmount: "100",
      targetAssetCode: "EUR",
    });

    await expect(
      FundService.contribute(userId, fund.id, { assetCode: "USD" }, "101"),
    ).rejects.toMatchObject({ code: "INSUFFICIENT_FUNDS" });
    expect(await prisma.fundBox.findUnique({
      where: { fundId_assetCode: { fundId: fund.id, assetCode: "USD" } },
    })).toBeNull();

    await FundService.contribute(userId, fund.id, { assetCode: "USD" }, "40");
    const fundBox = await prisma.fundBox.findUniqueOrThrow({
      where: { fundId_assetCode: { fundId: fund.id, assetCode: "USD" } },
    });
    expect(fundBox.color).toBe("#3B9E5F");

    const refreshed = await AssetBoxService.list(userId);
    const usd = refreshed.find((box) => box.assetCode === "USD");
    expect(usd?.totalOwned).toBe("100");
    expect(usd?.allocated).toBe("40");
    expect(usd?.available).toBe("60");

    const detail = await FundService.detail(userId, fund.id, "EUR");
    expect(detail.target?.targetAssetCode).toBe("EUR");
    expect(Number(detail.target?.currentValue)).toBeCloseTo(36.89, 2);
    expect(Number(detail.target?.percent)).toBeCloseTo(36.89, 2);
    expect(Number(detail.valuation.currentValue)).toBeCloseTo(36.89, 2);
  });
});

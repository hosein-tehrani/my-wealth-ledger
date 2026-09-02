import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/server/db/prisma";
import { AdminService } from "@/server/services/admin-service";
import { AssetCatalogRepository } from "@/server/repositories/asset-catalog-repository";

describe.sequential("admin user management", () => {
  let actorId = "";
  const createdIds: string[] = [];

  beforeEach(async () => {
    await AssetCatalogRepository.ensureSeeded();
    const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const actor = await prisma.user.create({
      data: {
        username: `admin-${suffix}`,
        usernameNorm: `admin-${suffix}`,
        passwordHash: "test-only",
        role: "ADMIN",
        preference: { create: {} },
      },
    });
    actorId = actor.id;
    createdIds.push(actor.id);
  });

  afterEach(async () => {
    await prisma.fund.deleteMany({ where: { ownerId: { in: createdIds } } });
    await prisma.user.deleteMany({ where: { id: { in: createdIds } } });
    createdIds.length = 0;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("creates a user with one Toman box and exposes it in admin status views", async () => {
    const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const created = await AdminService.createUser(actorId, {
      username: `member-${suffix}`,
      password: "secure-pass-123",
      firstName: "کاربر",
      lastName: "آزمایشی",
      email: `member-${suffix}@example.com`,
      phone: "09120000001",
      role: "USER",
      mustChangePassword: true,
    });
    createdIds.push(created.id);

    const boxes = await prisma.personalBox.findMany({ where: { userId: created.id } });
    expect(boxes).toHaveLength(1);
    expect(boxes[0]?.assetCode).toBe("IRR");

    const list = await AdminService.listUsers(`member-${suffix}`);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({
      id: created.id,
      status: "ACTIVE",
      role: "USER",
      boxCount: 1,
      mustChangePassword: true,
    });

    const portfolio = await AdminService.userAssets(created.id, "IRR");
    expect(portfolio.user.id).toBe(created.id);
    expect(portfolio.boxes).toHaveLength(1);
  });

  it("edits identity and role, disables the user, and revokes active sessions", async () => {
    const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const created = await AdminService.createUser(actorId, {
      username: `editable-${suffix}`,
      password: "secure-pass-123",
      role: "USER",
      mustChangePassword: false,
    });
    createdIds.push(created.id);
    await prisma.session.create({
      data: {
        id: `session-${suffix}`,
        tokenHash: `token-${suffix}`,
        userId: created.id,
        expiresAt: new Date(Date.now() + 60_000),
      },
    });

    await AdminService.updateUser(actorId, created.id, {
      firstName: "ویرایش‌شده",
      role: "ADMIN",
      status: "DISABLED",
      password: "new-secure-pass-456",
    });

    const user = await prisma.user.findUniqueOrThrow({ where: { id: created.id } });
    expect(user.firstName).toBe("ویرایش‌شده");
    expect(user.role).toBe("ADMIN");
    expect(user.status).toBe("DISABLED");
    expect(user.mustChangePassword).toBe(true);
    const session = await prisma.session.findUniqueOrThrow({ where: { id: `session-${suffix}` } });
    expect(session.revokedAt).not.toBeNull();
  });

  it("does not allow disabling the final active administrator", async () => {
    const otherActiveAdmins = await prisma.user.findMany({
      where: { id: { not: actorId }, role: "ADMIN", status: "ACTIVE" },
      select: { id: true },
    });
    const otherIds = otherActiveAdmins.map((admin) => admin.id);
    await prisma.user.updateMany({
      where: { id: { in: otherIds } },
      data: { status: "DISABLED" },
    });
    try {
      await expect(
        AdminService.updateUser(actorId, actorId, { status: "DISABLED" }),
      ).rejects.toMatchObject({ code: "CONFLICT" });
    } finally {
      await prisma.user.updateMany({
        where: { id: { in: otherIds } },
        data: { status: "ACTIVE" },
      });
    }
  });
});

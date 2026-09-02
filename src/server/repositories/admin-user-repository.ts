import { prisma, type Tx } from "../db/prisma";
import { normalizePhone } from "../auth/identifiers";

export const AdminUserRepository = {
  list(term?: string, db: Tx = prisma) {
    const normalized = term?.trim().toLowerCase() ?? "";
    return db.user.findMany({
      where: normalized
        ? {
            OR: [
              { usernameNorm: { contains: normalized } },
              { emailNorm: { contains: normalized } },
              { phoneNorm: { contains: normalizePhone(normalized) } },
              { firstName: { contains: term!.trim() } },
              { lastName: { contains: term!.trim() } },
            ],
          }
        : undefined,
      orderBy: [{ role: "asc" }, { createdAt: "asc" }],
      include: {
        _count: {
          select: {
            boxes: true,
            memberships: true,
            sessions: {
              where: { revokedAt: null, expiresAt: { gt: new Date() } },
            },
          },
        },
        loginAttempts: {
          where: { success: true },
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { createdAt: true },
        },
      },
    });
  },

  findBasic(userId: string, db: Tx = prisma) {
    return db.user.findUnique({ where: { id: userId } });
  },

  countActiveAdmins(db: Tx = prisma) {
    return db.user.count({ where: { role: "ADMIN", status: "ACTIVE" } });
  },

  findByNormalizedField(
    field: "usernameNorm" | "emailNorm" | "phoneNorm",
    value: string,
    db: Tx = prisma,
  ) {
    return db.user.findFirst({ where: { [field]: value } });
  },
};

import { prisma, type Tx } from "../db/prisma";
import { identifierWhere, normalizeEmail, normalizePhone, normalizeUsername } from "../auth/identifiers";

/** All User table access lives here. No Prisma calls from UI or route handlers. */
export const UserRepository = {
  findById(id: string, db: Tx = prisma) {
    return db.user.findUnique({ where: { id }, include: { preference: true } });
  },

  findByIdentifier(identifier: string, db: Tx = prisma) {
    return db.user.findFirst({ where: identifierWhere(identifier) });
  },

  countUsers(db: Tx = prisma) {
    return db.user.count();
  },

  async create(
    input: {
      username: string;
      passwordHash: string;
      email?: string | null;
      phone?: string | null;
      firstName?: string | null;
      lastName?: string | null;
      role?: "USER" | "ADMIN";
      mustChangePassword?: boolean;
    },
    db: Tx = prisma,
  ) {
    return db.user.create({
      data: {
        username: input.username.trim(),
        usernameNorm: normalizeUsername(input.username),
        email: input.email?.trim() || null,
        emailNorm: input.email ? normalizeEmail(input.email) : null,
        phone: input.phone?.trim() || null,
        phoneNorm: input.phone ? normalizePhone(input.phone) : null,
        firstName: input.firstName ?? null,
        lastName: input.lastName ?? null,
        passwordHash: input.passwordHash,
        role: input.role ?? "USER",
        mustChangePassword: input.mustChangePassword ?? false,
        preference: { create: {} },
      },
    });
  },

  updateProfile(
    id: string,
    data: Record<string, string | null | boolean>,
    db: Tx = prisma,
  ) {
    return db.user.update({ where: { id }, data });
  },

  updatePasswordHash(id: string, passwordHash: string, db: Tx = prisma) {
    return db.user.update({
      where: { id },
      data: { passwordHash, mustChangePassword: false },
    });
  },

  upsertPreference(
    userId: string,
    data: { irrDenomination?: string; theme?: string },
    db: Tx = prisma,
  ) {
    return db.userPreference.upsert({
      where: { userId },
      create: { userId, ...data },
      update: data,
    });
  },

  /** Identity search used by invitations and admin (spec §100). */
  search(term: string, limit = 20, db: Tx = prisma) {
    const normalized = term.trim().toLowerCase();
    return db.user.findMany({
      where: {
        OR: [
          { usernameNorm: { contains: normalized } },
          { emailNorm: { contains: normalized } },
          { phoneNorm: { contains: normalizePhone(term) } },
          { firstName: { contains: term } },
          { lastName: { contains: term } },
        ],
      },
      take: limit,
      orderBy: { createdAt: "desc" },
    });
  },
};

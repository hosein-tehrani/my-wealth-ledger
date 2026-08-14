import { PrismaClient } from "@prisma/client";

/**
 * Prisma singleton. SQLite foreign keys are enabled explicitly because SQLite
 * defaults them OFF per-connection (spec §70).
 */

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (!globalForPrisma.prisma) {
  globalForPrisma.prisma = prisma;
  void prisma.$executeRawUnsafe("PRAGMA foreign_keys = ON;").catch(() => {
    /* pragma failures must not crash boot; migrations enforce FKs too */
  });
  // journal_mode returns a row, so it must go through $queryRawUnsafe.
  void prisma.$queryRawUnsafe("PRAGMA journal_mode = WAL;").catch(() => {});
}

/** Transaction client type usable by repositories and services. */
export type Tx = Omit<
  PrismaClient,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>;

/**
 * Every multi-step financial operation MUST run through this (spec §3 rule 4).
 * Any thrown error rolls the whole unit of work back.
 */
export function transaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
  return prisma.$transaction(fn, { timeout: 15_000 });
}

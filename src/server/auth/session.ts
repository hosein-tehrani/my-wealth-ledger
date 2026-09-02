import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { config } from "../config";
import { prisma, type Tx } from "../db/prisma";
import { errors } from "../errors";

/**
 * Server-side session management (spec §50).
 *
 * The raw token lives ONLY in an HttpOnly cookie. The database stores a keyed
 * hash, so a database leak cannot be replayed as a session. Tokens are never
 * written to localStorage/sessionStorage or exposed to client JS.
 */

export interface SessionUser {
  id: string;
  username: string;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null;
  email: string | null;
  phone: string | null;
  role: "USER" | "ADMIN";
  status: "ACTIVE" | "DISABLED";
  mustChangePassword: boolean;
  irrDenomination: "RIAL" | "TOMAN";
  theme: string;
}

function hashToken(token: string): string {
  return createHash("sha256").update(`${config.session.secret}:${token}`).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

export async function createSession(userId: string, meta: { userAgent?: string; ip?: string }) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + config.session.ttlSeconds * 1000);

  await prisma.session.create({
    data: {
      id: randomBytes(16).toString("hex"),
      tokenHash: hashToken(token),
      userId,
      userAgent: meta.userAgent?.slice(0, 255) ?? null,
      ip: meta.ip ?? null,
      expiresAt,
    },
  });

  const store = await cookies();
  store.set(config.session.cookieName, token, {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });

  return { expiresAt };
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(config.session.cookieName)?.value;
  if (token) {
    await prisma.session.updateMany({
      where: { tokenHash: hashToken(token), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
  store.delete(config.session.cookieName);
}

export async function revokeAllSessions(userId: string, db: Tx = prisma): Promise<void> {
  await db.session.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

/** Returns the authenticated user or null. Validated fully server-side. */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(config.session.cookieName)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: { include: { preference: true } } },
  });

  if (!session || !safeEqual(session.tokenHash, hashToken(token))) return null;
  if (session.revokedAt || session.expiresAt.getTime() <= Date.now()) return null;
  if (session.user.status !== "ACTIVE") return null;

  const { user } = session;
  return {
    id: user.id,
    username: user.username,
    firstName: user.firstName,
    lastName: user.lastName,
    avatarUrl: user.avatarUrl,
    email: user.email,
    phone: user.phone,
    role: user.role as "USER" | "ADMIN",
    status: user.status as "ACTIVE" | "DISABLED",
    mustChangePassword: user.mustChangePassword,
    irrDenomination: (user.preference?.irrDenomination ?? "TOMAN") as "RIAL" | "TOMAN",
    theme: user.preference?.theme ?? "system",
  };
}

/** Use in every protected route handler / server component. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw errors.unauthenticated();
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  // Roles are read from the database per request — never trusted from the client.
  if (user.role !== "ADMIN") throw errors.forbidden("این بخش فقط برای مدیران است.");
  return user;
}

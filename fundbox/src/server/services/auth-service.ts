import { config } from "../config";
import { prisma } from "../db/prisma";
import { errors } from "../errors";
import { hashPassword, verifyPassword } from "../auth/password";
import { createSession, destroySession, revokeAllSessions } from "../auth/session";
import { UserRepository } from "../repositories/user-repository";
import { AssetBoxService } from "./asset-box-service";

/**
 * AuthService — login, logout, bootstrap. Includes brute-force throttling
 * (spec §75) and the disabled-user rule (spec §56).
 */
export const AuthService = {
  async login(
    input: { identifier: string; password: string },
    meta: { userAgent?: string; ip?: string },
  ) {
    await assertNotThrottled(input.identifier, meta.ip);

    const user = await UserRepository.findByIdentifier(input.identifier);
    const ok = user ? await verifyPassword(user.passwordHash, input.password) : false;

    await prisma.loginAttempt.create({
      data: {
        identifier: input.identifier.slice(0, 120),
        userId: user?.id ?? null,
        ip: meta.ip ?? null,
        success: ok && user?.status === "ACTIVE",
      },
    });

    // Identical message for unknown user and wrong password (no enumeration).
    if (!user || !ok) {
      throw errors.validation("نام کاربری یا رمز عبور درست نیست.");
    }
    if (user.status !== "ACTIVE") {
      throw errors.forbidden("حساب تو غیرفعال شده است. با مدیر تماس بگیر.");
    }

    await createSession(user.id, meta);
    return { mustChangePassword: user.mustChangePassword };
  },

  async logout() {
    await destroySession();
  },

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await UserRepository.findById(userId);
    if (!user) throw errors.notFound();
    if (!(await verifyPassword(user.passwordHash, currentPassword))) {
      throw errors.validation("رمز عبور فعلی درست نیست.");
    }
    await UserRepository.updatePasswordHash(userId, await hashPassword(newPassword));
    // Other devices are logged out; the current cookie is re-issued by the caller.
    await revokeAllSessions(userId);
  },

  /**
   * Idempotent initial admin bootstrap (spec §52, §104).
   * Runs only when the users table is empty. Never logs the password.
   */
  async bootstrapInitialAdmin(): Promise<{ created: boolean }> {
    const existing = await UserRepository.countUsers();
    if (existing > 0) return { created: false };

    const admin = await UserRepository.create({
      username: config.bootstrap.adminUsername,
      passwordHash: await hashPassword(config.bootstrap.adminPassword),
      role: "ADMIN",
      // Strongly encourage rotating the bootstrap credential after first login.
      mustChangePassword: true,
    });

    // A new user gets exactly ONE box: Toman (spec §7).
    await AssetBoxService.createDefaultBox(admin.id);
    return { created: true };
  },
};

async function assertNotThrottled(identifier: string, ip?: string) {
  const since = new Date(Date.now() - config.auth.attemptWindowSeconds * 1000);
  const failures = await prisma.loginAttempt.count({
    where: {
      success: false,
      createdAt: { gte: since },
      OR: [{ identifier: identifier.slice(0, 120) }, ...(ip ? [{ ip }] : [])],
    },
  });
  if (failures >= config.auth.maxFailedAttempts) throw errors.rateLimited();
}

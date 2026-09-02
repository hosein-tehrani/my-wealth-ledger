import { Prisma } from "@prisma/client";
import { prisma, transaction, type Tx } from "../db/prisma";
import { errors } from "../errors";
import { hashPassword } from "../auth/password";
import { revokeAllSessions } from "../auth/session";
import { normalizeEmail, normalizePhone, normalizeUsername } from "../auth/identifiers";
import { UserRepository } from "../repositories/user-repository";
import { AssetBoxService } from "./asset-box-service";
import { PortfolioService } from "./portfolio-service";
import { logActivity } from "./asset-box-service";
import { AdminUserRepository } from "../repositories/admin-user-repository";

/**
 * AdminService — user administration (spec §100, §104).
 *
 * Roles are always read from the database; the client never asserts its own
 * role. Passwords are hashed with Argon2id and never returned.
 */

export interface AdminUserRow {
  id: string;
  username: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  role: "USER" | "ADMIN";
  status: "ACTIVE" | "DISABLED";
  mustChangePassword: boolean;
  boxCount: number;
  fundCount: number;
  activeSessionCount: number;
  lastLoginAt: string | null;
  createdAt: string;
}

export const AdminService = {
  async listUsers(term?: string): Promise<AdminUserRow[]> {
    const users = await AdminUserRepository.list(term);

    return users.map((user) => ({
      id: user.id,
      username: user.username,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      role: user.role as "USER" | "ADMIN",
      status: user.status as "ACTIVE" | "DISABLED",
      mustChangePassword: user.mustChangePassword,
      boxCount: user._count.boxes,
      fundCount: user._count.memberships,
      activeSessionCount: user._count.sessions,
      lastLoginAt: user.loginAttempts[0]?.createdAt.toISOString() ?? null,
      createdAt: user.createdAt.toISOString(),
    }));
  },

  async createUser(
    actorId: string,
    input: {
      username: string;
      password: string;
      firstName?: string;
      lastName?: string;
      email?: string;
      phone?: string;
      role: "USER" | "ADMIN";
      mustChangePassword: boolean;
    },
  ) {
    await assertIdentifiersFree(null, input);

    const passwordHash = await hashPassword(input.password);
    try {
      return await transaction(async (tx) => {
        const user = await UserRepository.create(
          {
            username: input.username,
            passwordHash,
            email: input.email || null,
            phone: input.phone || null,
            firstName: input.firstName || null,
            lastName: input.lastName || null,
            role: input.role,
            mustChangePassword: input.mustChangePassword,
          },
          tx,
        );

        // A brand-new user gets exactly one Toman box in the same transaction.
        await AssetBoxService.createDefaultBox(user.id, tx);
        await logActivity(
          actorId,
          "ADMIN_USER_CREATED",
          user.id,
          { username: user.username },
          tx,
        );
        return { id: user.id };
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw errors.conflict("نام کاربری، ایمیل یا شماره موبایل قبلاً ثبت شده است.");
      }
      throw error;
    }
  },

  async updateUser(
    actorId: string,
    userId: string,
    input: {
      username?: string;
      firstName?: string;
      lastName?: string;
      email?: string;
      phone?: string;
      role?: "USER" | "ADMIN";
      status?: "ACTIVE" | "DISABLED";
      password?: string;
    },
  ) {
    const existing = await AdminUserRepository.findBasic(userId);
    if (!existing) throw errors.notFound("این کاربر پیدا نشد.");

    await assertIdentifiersFree(userId, input);

    // Never let an admin lock the product out of every administrator.
    if (
      existing.role === "ADMIN" &&
      existing.status === "ACTIVE" &&
      (input.role === "USER" || input.status === "DISABLED")
    ) {
      const activeAdmins = await AdminUserRepository.countActiveAdmins();
      if (activeAdmins <= 1) {
        throw errors.conflict("حداقل یک مدیر فعال باید باقی بماند.");
      }
    }

    const data: Record<string, string | null | boolean> = {};
    if (input.firstName !== undefined) data.firstName = input.firstName || null;
    if (input.lastName !== undefined) data.lastName = input.lastName || null;
    if (input.role !== undefined) data.role = input.role;
    if (input.status !== undefined) data.status = input.status;
    if (input.username) {
      data.username = input.username.trim();
      data.usernameNorm = normalizeUsername(input.username);
    }
    if (input.email !== undefined) {
      data.email = input.email || null;
      data.emailNorm = input.email ? normalizeEmail(input.email) : null;
    }
    if (input.phone !== undefined) {
      data.phone = input.phone || null;
      data.phoneNorm = input.phone ? normalizePhone(input.phone) : null;
    }
    if (input.password) {
      data.passwordHash = await hashPassword(input.password);
      data.mustChangePassword = true;
    }

    try {
      return await transaction(async (tx) => {
        if (Object.keys(data).length > 0) {
          await UserRepository.updateProfile(userId, data, tx);
        }
        // A password reset or disable invalidates every session atomically.
        if (input.password || input.status === "DISABLED") {
          await revokeAllSessions(userId, tx);
        }
        await logActivity(
          actorId,
          "ADMIN_USER_UPDATED",
          userId,
          { username: existing.username },
          tx,
        );
        return { id: userId };
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw errors.conflict("نام کاربری، ایمیل یا شماره موبایل قبلاً ثبت شده است.");
      }
      throw error;
    }
  },

  /** Read-only view of another user's portfolio for support purposes. */
  async userAssets(userId: string, displayAssetCode?: string) {
    const user = await AdminUserRepository.findBasic(userId);
    if (!user) throw errors.notFound("این کاربر پیدا نشد.");
    const dashboard = await PortfolioService.dashboard(userId, displayAssetCode);
    return {
      user: {
        id: user.id,
        username: user.username,
        displayName:
          [user.firstName, user.lastName].filter(Boolean).join(" ").trim() || user.username,
      },
      ...dashboard,
    };
  },
};

async function assertIdentifiersFree(
  userId: string | null,
  input: { username?: string; email?: string; phone?: string },
  db: Tx = prisma,
) {
  const checks: { field: "usernameNorm" | "emailNorm" | "phoneNorm"; value: string; message: string }[] =
    [];

  if (input.username) {
    checks.push({
      field: "usernameNorm",
      value: normalizeUsername(input.username),
      message: "این نام کاربری قبلاً گرفته شده است.",
    });
  }
  if (input.email) {
    checks.push({
      field: "emailNorm",
      value: normalizeEmail(input.email),
      message: "این ایمیل قبلاً ثبت شده است.",
    });
  }
  if (input.phone) {
    checks.push({
      field: "phoneNorm",
      value: normalizePhone(input.phone),
      message: "این شماره موبایل قبلاً ثبت شده است.",
    });
  }

  for (const check of checks) {
    const found = await AdminUserRepository.findByNormalizedField(check.field, check.value, db);
    if (found && found.id !== userId) throw errors.conflict(check.message);
  }
}

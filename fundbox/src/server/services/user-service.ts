import { errors } from "../errors";
import { prisma } from "../db/prisma";
import { UserRepository } from "../repositories/user-repository";
import { normalizeEmail, normalizePhone, normalizeUsername } from "../auth/identifiers";
import { logActivity } from "./asset-box-service";

/** UserService — profile reads/writes with identifier uniqueness enforcement. */
export const UserService = {
  async profile(userId: string) {
    const user = await UserRepository.findById(userId);
    if (!user) throw errors.notFound();
    return {
      id: user.id,
      username: user.username,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      avatarUrl: user.avatarUrl,
      role: user.role,
      irrDenomination: user.preference?.irrDenomination ?? "TOMAN",
      theme: user.preference?.theme ?? "system",
      mustChangePassword: user.mustChangePassword,
      createdAt: user.createdAt.toISOString(),
    };
  },

  async updateProfile(
    userId: string,
    input: {
      firstName?: string;
      lastName?: string;
      username?: string;
      email?: string;
      phone?: string;
      avatarUrl?: string;
      irrDenomination?: "RIAL" | "TOMAN";
      theme?: "light" | "dark" | "system";
    },
  ) {
    const data: Record<string, string | null> = {};

    if (input.firstName !== undefined) data.firstName = input.firstName || null;
    if (input.lastName !== undefined) data.lastName = input.lastName || null;
    if (input.avatarUrl !== undefined) data.avatarUrl = input.avatarUrl || null;

    if (input.username) {
      const usernameNorm = normalizeUsername(input.username);
      await assertUnique("usernameNorm", usernameNorm, userId, "این نام کاربری قبلاً گرفته شده.");
      data.username = input.username.trim();
      data.usernameNorm = usernameNorm;
    }

    if (input.email !== undefined) {
      const emailNorm = input.email ? normalizeEmail(input.email) : null;
      if (emailNorm) {
        await assertUnique("emailNorm", emailNorm, userId, "این ایمیل قبلاً ثبت شده است.");
      }
      data.email = input.email || null;
      data.emailNorm = emailNorm;
    }

    if (input.phone !== undefined) {
      const phoneNorm = input.phone ? normalizePhone(input.phone) : null;
      if (phoneNorm) {
        await assertUnique("phoneNorm", phoneNorm, userId, "این شماره موبایل قبلاً ثبت شده است.");
      }
      data.phone = input.phone || null;
      data.phoneNorm = phoneNorm;
    }

    if (Object.keys(data).length > 0) await UserRepository.updateProfile(userId, data);

    if (input.irrDenomination || input.theme) {
      await UserRepository.upsertPreference(userId, {
        ...(input.irrDenomination ? { irrDenomination: input.irrDenomination } : {}),
        ...(input.theme ? { theme: input.theme } : {}),
      });
    }

    await logActivity(userId, "PROFILE_UPDATED");
    return this.profile(userId);
  },
};

async function assertUnique(
  field: "usernameNorm" | "emailNorm" | "phoneNorm",
  value: string,
  userId: string,
  message: string,
) {
  const existing = await prisma.user.findFirst({ where: { [field]: value } });
  if (existing && existing.id !== userId) throw errors.conflict(message);
}

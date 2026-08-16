import { z } from "zod";

/** Admin user-management payloads (spec §100, §104). */

const identifierPart = z.string().trim().max(120);

export const createUserSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "نام کاربری باید حداقل ۳ نویسه باشد.")
    .max(40, "نام کاربری طولانی است."),
  password: z.string().min(8, "رمز عبور باید حداقل ۸ نویسه باشد.").max(128),
  firstName: identifierPart.optional(),
  lastName: identifierPart.optional(),
  email: z.union([z.string().trim().email("ایمیل معتبر نیست."), z.literal("")]).optional(),
  phone: identifierPart.optional(),
  role: z.enum(["USER", "ADMIN"]).default("USER"),
  mustChangePassword: z.boolean().default(true),
});

export const updateUserSchema = z.object({
  username: z.string().trim().min(3).max(40).optional(),
  firstName: identifierPart.optional(),
  lastName: identifierPart.optional(),
  email: z.union([z.string().trim().email("ایمیل معتبر نیست."), z.literal("")]).optional(),
  phone: identifierPart.optional(),
  role: z.enum(["USER", "ADMIN"]).optional(),
  status: z.enum(["ACTIVE", "DISABLED"]).optional(),
  /** When present the password is reset and every other session is revoked. */
  password: z.string().min(8, "رمز عبور باید حداقل ۸ نویسه باشد.").max(128).optional(),
});

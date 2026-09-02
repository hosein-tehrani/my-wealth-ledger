import { z } from "zod";
import { toAsciiDigits } from "@/lib/formatting/date";
import { COLOR_PALETTE } from "@/lib/assets";

/** Accepts Persian digits and normalizes to a decimal-safe ASCII string. */
export const quantityString = z
  .string()
  .trim()
  .min(1, "مقدار را وارد کن.")
  .transform((value) => toAsciiDigits(value).replace(/[,٬]/g, "").replace(/٫/g, "."))
  .refine((value) => /^\d+(\.\d+)?$/.test(value), "مقدار باید یک عدد مثبت باشد.")
  .refine((value) => Number(value) > 0, "مقدار باید بزرگ‌تر از صفر باشد.");

export const hexColor = z
  .string()
  .regex(/^#[0-9A-Fa-f]{6}$/, "رنگ انتخاب‌شده معتبر نیست.")
  .default(COLOR_PALETTE[0]);

export const loginSchema = z.object({
  identifier: z.string().trim().min(3, "نام کاربری، ایمیل یا شماره موبایل را وارد کن."),
  password: z.string().min(1, "رمز عبور را وارد کن."),
});

export const createBoxSchema = z.object({
  assetCode: z.string().trim().min(2).max(16).toUpperCase(),
  // Optional: when omitted the catalog label for the asset is used.
  name: z.string().trim().max(40).optional().or(z.literal("")),
  color: hexColor,
});

export const updateBoxSchema = z.object({
  name: z.string().trim().min(1).max(40).optional(),
  color: hexColor.optional(),
});

export const amountSchema = z.object({
  amount: quantityString,
  note: z.string().trim().max(200).optional(),
});

export const reorderSchema = z.object({
  orderedIds: z.array(z.string().min(1)).min(1),
});

export const profileSchema = z.object({
  firstName: z.string().trim().max(40).optional().or(z.literal("")),
  lastName: z.string().trim().max(40).optional().or(z.literal("")),
  username: z
    .string()
    .trim()
    .min(3, "نام کاربری حداقل ۳ نویسه است.")
    .max(32)
    .regex(/^[A-Za-z0-9._-]+$/, "نام کاربری فقط می‌تواند حرف انگلیسی، رقم، نقطه و خط تیره باشد.")
    .optional(),
  email: z.string().trim().email("ایمیل معتبر نیست.").optional().or(z.literal("")),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
  irrDenomination: z.enum(["RIAL", "TOMAN"]).optional(),
  theme: z.enum(["light", "dark", "system"]).optional(),
  avatarUrl: z.string().trim().max(500).optional().or(z.literal("")),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "رمز عبور فعلی را وارد کن."),
  newPassword: z.string().min(4, "رمز عبور جدید حداقل ۴ نویسه است.").max(200),
});

export const historyQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
  assetCode: z.string().trim().toUpperCase().optional(),
  type: z.string().trim().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export const valuationQuerySchema = z.object({
  currency: z.string().trim().toUpperCase().default("IRR"),
});

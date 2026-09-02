import { z } from "zod";
import { hexColor, quantityString } from "./schemas";

/** Zod contracts for the fund surface (phases 6–9). */

/** Optional target: empty string means "no target". */
const optionalQuantity = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value.replace(/[,٬]/g, "").replace(/٫/g, ".") : ""))
  .refine((value) => value === "" || /^\d+(\.\d+)?$/.test(value), "مبلغ هدف باید عددی باشد.")
  .refine((value) => value === "" || Number(value) > 0, "مبلغ هدف باید بزرگ‌تر از صفر باشد.");

export const createFundSchema = z.object({
  name: z.string().trim().min(1, "یک نام برای صندوق انتخاب کن.").max(60),
  description: z.string().trim().max(300).optional().or(z.literal("")),
  color: hexColor,
  targetAmount: optionalQuantity,
  targetAssetCode: z.string().trim().toUpperCase().max(16).optional().or(z.literal("")),
});

export const addFundBoxSchema = z.object({
  assetCode: z.string().trim().min(2).max(16).toUpperCase(),
  name: z.string().trim().min(1).max(40).optional(),
  color: hexColor.optional(),
});

export const addMemberSchema = z.object({
  identifier: z.string().trim().min(3, "نام کاربری، ایمیل یا شماره موبایل عضو را وارد کن."),
});

/**
 * Either an existing fundBoxId or an assetCode (the fund box is then created
 * on the fly inside the same transaction — spec rule 13).
 */
export const fundAmountSchema = z
  .object({
    fundBoxId: z.string().min(1).optional(),
    assetCode: z.string().trim().toUpperCase().min(2).max(16).optional(),
    amount: quantityString,
    note: z.string().trim().max(200).optional(),
  })
  .refine((value) => Boolean(value.fundBoxId || value.assetCode), "باکس مقصد مشخص نیست.");


export const cancelFundSchema = z.object({
  note: z.string().trim().max(200).optional(),
});

/** Consumed may legitimately be zero, so it is not `quantityString`. */
const consumedString = z
  .string()
  .trim()
  .default("0")
  .transform((value) => value.replace(/[,٬]/g, "").replace(/٫/g, "."))
  .refine((value) => /^\d+(\.\d+)?$/.test(value), "مقدار مصرف‌شده باید عددی و بزرگ‌تر یا مساوی صفر باشد.");

export const completeFundSchema = z.object({
  note: z.string().trim().max(200).optional(),
  boxes: z
    .array(
      z.object({
        fundBoxId: z.string().min(1),
        consumed: consumedString,
        distribution: z.enum(["PROPORTIONAL", "MANUAL"]).default("PROPORTIONAL"),
        shares: z
          .array(z.object({ userId: z.string().min(1), amount: consumedString }))
          .optional(),
      }),
    )
    .min(1, "برای اتمام صندوق، وضعیت هر باکس را مشخص کن."),
});

export const completionPreviewSchema = z.object({
  consumed: z.record(z.string(), consumedString).optional(),
});

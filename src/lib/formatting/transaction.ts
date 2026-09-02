import { formatQuantity, type IrrDenomination } from "./number";

export interface TransactionInfo {
  type: string;
  direction?: "IN" | "OUT";
  amount: string;
  assetCode: string;
  boxName?: string | null;
  fundName?: string | null;
  actorName?: string | null;
  note?: string | null;
}

export const TRANSACTION_TYPE_LABELS: Record<string, string> = {
  DEPOSIT: "واریز",
  WITHDRAWAL: "برداشت",
  FUND_CONTRIBUTION: "افزودن به صندوق",
  FUND_WITHDRAWAL: "برداشت از صندوق",
  FUND_CONSUMPTION: "مصرف در صندوق",
  FUND_REDISTRIBUTION: "بازتوزیع سهم",
  FUND_RETURN_FUND_CANCELLED: "بازگشت پس از لغو صندوق",
  FUND_RETURN_FUND_COMPLETED: "بازگشت پس از تکمیل صندوق",
  FUND_RETURN_MEMBER_LEFT: "بازگشت پس از خروج عضو",
  FUND_RETURN_MEMBER_REMOVED: "بازگشت پس از حذف عضو",
  FUND_RETURN_FUND_CLOSED: "بازگشت از صندوق",
};

export function formatTransactionDescription(
  tx: TransactionInfo,
  opts: { denomination?: IrrDenomination } = {},
): string {
  const formattedAmount = formatQuantity(tx.amount, tx.assetCode, {
    denomination: opts.denomination,
    withUnit: true,
  });

  const actor = tx.actorName || "کاربر";
  const fund = tx.fundName ? `صندوق «${tx.fundName}»` : "صندوق";
  const box = tx.boxName ? `باکس ${tx.boxName}` : "باکس";

  switch (tx.type) {
    case "DEPOSIT":
      return `${actor} مبلغ ${formattedAmount} به ${box} واریز کرد.`;
    case "WITHDRAWAL":
      return `${actor} مبلغ ${formattedAmount} از ${box} برداشت کرد.`;
    case "FUND_CONTRIBUTION":
      return `${actor} مقدار ${formattedAmount} از ${box} به ${fund} اضافه کرد.`;
    case "FUND_WITHDRAWAL":
      return `${actor} مقدار ${formattedAmount} از ${fund} برداشت و به ${box} منتقل کرد.`;
    case "FUND_CONSUMPTION":
      return `${formattedAmount} از سهم ${actor} در ${fund} مصرف شد.`;
    case "FUND_REDISTRIBUTION":
      return `${formattedAmount} از سهم ${actor} در ${fund} بازتوزیع شد.`;
    case "FUND_RETURN_FUND_CANCELLED":
      return `${formattedAmount} پس از لغو ${fund} به ${box} بازگردانده شد.`;
    case "FUND_RETURN_FUND_COMPLETED":
      return `${formattedAmount} پس از تکمیل ${fund} به ${box} بازگردانده شد.`;
    case "FUND_RETURN_MEMBER_LEFT":
      return `${formattedAmount} پس از خروج از ${fund} به ${box} بازگردانده شد.`;
    case "FUND_RETURN_MEMBER_REMOVED":
      return `${formattedAmount} پس از حذف عضو از ${fund} به ${box} بازگردانده شد.`;
    case "FUND_RETURN_FUND_CLOSED":
      return `${formattedAmount} از ${fund} به ${box} بازگردانده شد.`;
    default:
      return `یک تراکنش مالی به مقدار ${formattedAmount} در ${box} ثبت شد.`;
  }
}

export function formatAuditActionDescription(
  action: string,
  meta?: Record<string, unknown> | null,
): string {
  switch (action) {
    case "BOX_CREATED":
      return meta?.name ? `ایجاد باکس «${meta.name}»` : "ایجاد باکس جدید";
    case "BOX_RENAMED":
      return meta?.to ? `تغییر نام باکس به «${meta.to}»` : "تغییر نام باکس";
    case "BOX_COLOR_CHANGED":
      return "تغییر رنگ باکس";
    case "BOX_DELETED":
      return "حذف باکس";
    case "BOXES_REORDERED":
      return "مرتب‌سازی باکس‌ها";
    case "PROFILE_UPDATED":
      return "به‌روزرسانی پروفایل";
    case "PASSWORD_CHANGED":
      return "تغییر رمز عبور";
    case "ADMIN_USER_CREATED":
      return meta?.username ? `ایجاد حساب کاربری «${meta.username}»` : "ایجاد حساب کاربری";
    case "ADMIN_USER_UPDATED":
      return meta?.username ? `ویرایش حساب کاربری «${meta.username}»` : "ویرایش حساب کاربری";
    case "FUND_CREATED":
      return meta?.name ? `ایجاد صندوق «${meta.name}»` : "ایجاد صندوق جدید";
    case "MEMBER_ADDED":
      return "افزودن عضو جدید به صندوق";
    case "FUND_CANCELLED":
      return "لغو صندوق";
    case "FUND_COMPLETED":
      return "تکمیل صندوق";
    default:
      return "یک فعالیت جدید ثبت شد.";
  }
}

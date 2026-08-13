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
      return `واریز ${formattedAmount} به ${box}`;
    case "WITHDRAWAL":
      return `برداشت ${formattedAmount} از ${box}`;
    case "FUND_CONTRIBUTION":
      return `${actor} به ${fund} مقدار ${formattedAmount} اضافه کرد.`;
    case "FUND_WITHDRAWAL":
      return `${actor} از ${fund} مقدار ${formattedAmount} برداشت کرد.`;
    case "FUND_CONSUMPTION":
      return `مقدار ${formattedAmount} از سهم ${actor} در ${fund} مصرف شد.`;
    case "FUND_REDISTRIBUTION":
      return `تنظیم و بازتوزیع سهم به مقدار ${formattedAmount} در ${fund}`;
    case "FUND_RETURN_FUND_CANCELLED":
      return `بازگشت ${formattedAmount} از ${fund} به ${box} (لغو صندوق)`;
    case "FUND_RETURN_FUND_COMPLETED":
      return `بازگشت ${formattedAmount} از ${fund} به ${box} (تکمیل صندوق)`;
    case "FUND_RETURN_MEMBER_LEFT":
      return `بازگشت ${formattedAmount} از ${fund} به ${box} (خروج از صندوق)`;
    case "FUND_RETURN_MEMBER_REMOVED":
      return `بازگشت ${formattedAmount} از ${fund} به ${box} (حذف از صندوق)`;
    case "FUND_RETURN_FUND_CLOSED":
      return `بازگشت ${formattedAmount} از ${fund} به ${box}`;
    default:
      if (tx.direction === "IN") {
        return `افزایش ${formattedAmount} در ${box}${tx.note ? ` (${tx.note})` : ""}`;
      }
      return `کاهش ${formattedAmount} از ${box}${tx.note ? ` (${tx.note})` : ""}`;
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
      return meta?.newName ? `تغییر نام باکس به «${meta.newName}»` : "تغییر نام باکس";
    case "BOX_COLOR_CHANGED":
      return "تغییر رنگ باکس";
    case "BOX_DELETED":
      return "حذف باکس";
    case "FUND_CREATED":
      return meta?.name ? `ایجاد صندوق «${meta.name}»` : "ایجاد صندوق جدید";
    case "MEMBER_ADDED":
      return "افزودن عضو جدید به صندوق";
    case "FUND_CANCELLED":
      return "لغو صندوق";
    case "FUND_COMPLETED":
      return "تکمیل صندوق";
    default:
      return action;
  }
}

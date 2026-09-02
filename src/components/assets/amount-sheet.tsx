"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { api, FundboxApiError } from "@/lib/api-client";
import { formatQuantity, type IrrDenomination } from "@/lib/formatting/number";
import { formatNumericInput, cleanNumericValue } from "@/lib/formatting/number-input";
import { exceedsPrecision, q, rialToToman, tomanToRial } from "@/lib/quantity";
import type { BoxCardData } from "./box-card";

/**
 * Deposit / withdraw sheet. Shows Total / Invested / Available before a
 * withdrawal and offers "همه" (spec §12, §29). The server re-validates
 * everything — this is convenience only.
 */
export function AmountSheet({
  box,
  mode,
  denomination,
  onClose,
  onDone,
}: {
  box: BoxCardData | null;
  mode: "deposit" | "withdraw";
  denomination: IrrDenomination;
  onClose: () => void;
  onDone: () => void;
}) {
  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!box) return null;

  const isToman = box.assetCode === "IRR" && denomination === "TOMAN";
  const availableInput = isToman ? rialToToman(box.available).toFixed(0) : box.available;
  const cleanedAmount = cleanNumericValue(amount);
  const canonicalAmount = cleanedAmount
    ? isToman
      ? tomanToRial(cleanedAmount)
      : q(cleanedAmount)
    : q(0);
  const validationError =
    amount.length === 0
      ? null
      : canonicalAmount.lte(0)
        ? "لطفاً یک مقدار معتبر وارد کنید."
        : exceedsPrecision(canonicalAmount, box.assetCode)
          ? box.assetCode.startsWith("GOLD")
            ? "برای طلا حداکثر ۴ رقم اعشار مجاز است."
            : box.assetCode === "IRR"
              ? "برای تومان/ریال مقدار اعشاری مجاز نیست."
              : "برای ارز حداکثر ۲ رقم اعشار مجاز است."
          : mode === "withdraw" && canonicalAmount.gt(q(box.available))
            ? "مقدار وارد شده بیشتر از موجودی قابل استفاده باکس شماست."
            : null;

  async function submit() {
    setError(null);
    setLoading(true);
    try {
      const cleaned = cleanNumericValue(amount);
      if (!cleaned || Number(cleaned) <= 0) {
        setError("لطفاً یک مقدار معتبر وارد کنید.");
        setLoading(false);
        return;
      }
      // Toman input is converted to canonical Rial before it reaches the API.
      const payload = isToman ? tomanToRial(cleaned).toString() : cleaned;
      await api.post(`/assets/boxes/${box!.id}/${mode}`, { amount: payload });
      toast.success(mode === "deposit" ? "واریز با موفقیت ثبت شد." : "برداشت با موفقیت ثبت شد.");
      setAmount("");
      onDone();
      onClose();
    } catch (caught) {
      setError(caught instanceof FundboxApiError ? caught.info.message : "ثبت انجام نشد.");
    } finally {
      setLoading(false);
    }
  }

  function handleAmountChange(value: string) {
    setError(null);
    setAmount(formatNumericInput(value));
  }

  return (
    <Sheet
      open
      onOpenChange={(open) => !open && onClose()}
      title={`${mode === "deposit" ? "واریز به" : "برداشت از"} ${box.name}`}
      description={
        mode === "withdraw" ? "فقط می‌توانی از موجودی قابل استفاده برداشت کنی." : undefined
      }
      footer={
        <div className="flex gap-2">
          <Button variant="ghost" className="flex-1" onClick={onClose}>
            لغو
          </Button>
          <Button
            className="flex-1"
            loading={loading}
            onClick={submit}
            disabled={!amount || validationError !== null}
          >
            تأیید
          </Button>
        </div>
      }
    >
      {mode === "withdraw" ? (
        <dl className="mb-4 grid grid-cols-3 gap-2 text-center text-xs">
          {[
            { label: "کل", value: box.totalOwned },
            { label: "سرمایه‌گذاری‌شده", value: box.allocated },
            { label: "قابل استفاده", value: box.available },
          ].map((row) => (
            <div key={row.label} className="rounded-[var(--radius-field)] bg-muted px-2 py-2">
              <dt className="text-muted-foreground">{row.label}</dt>
              <dd className="num mt-0.5 font-bold">
                {formatQuantity(row.value, box.assetCode, { denomination })}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}

      <Field
        label="مقدار"
        value={amount}
        onChange={(event) => handleAmountChange(event.target.value)}
        inputMode="decimal"
        dir="ltr"
        error={error ?? validationError}
        hint={
          box.assetCode === "IRR"
            ? denomination === "TOMAN"
              ? "مقدار را به تومان وارد کن."
              : "مقدار را به ریال وارد کن."
            : box.assetCode.startsWith("GOLD")
              ? "تا ۴ رقم اعشار مجاز است."
              : "تا ۲ رقم اعشار مجاز است."
        }
        suffix={
          mode === "withdraw" ? (
            <Button
              type="button"
              size="sm"
              variant="soft"
              pill
              className="h-8"
              onClick={() => handleAmountChange(availableInput)}
            >
              همه
            </Button>
          ) : null
        }
      />
    </Sheet>
  );
}

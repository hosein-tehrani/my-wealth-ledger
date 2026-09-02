"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardMeta, CardTitle, Skeleton } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { api, FundboxApiError } from "@/lib/api-client";
import { formatQuantity, type IrrDenomination } from "@/lib/formatting/number";
import { cleanNumericValue, formatNumericInput } from "@/lib/formatting/number-input";
import { exceedsPrecision, q, rialToToman, tomanToRial, ZERO } from "@/lib/quantity";
import type { FundDetail } from "./fund-detail";

interface PreviewMember {
  userId: string;
  displayName: string;
  share: string;
  consumed: string;
  returned: string;
  percent: number;
}

interface PreviewBox {
  fundBoxId: string;
  name: string;
  assetCode: string;
  color: string;
  total: string;
  consumed: string;
  remainder: string;
  members: PreviewMember[];
}

type Mode = "PROPORTIONAL" | "MANUAL";

/**
 * Owner-only completion workflow. The owner declares, per box, how much was
 * genuinely consumed, then chooses how the remainder goes back: proportional
 * (default) or manual per member. The server recomputes everything.
 */
export function CompletionSheet({
  fund,
  denomination,
  onClose,
  onDone,
}: {
  fund: FundDetail;
  denomination: IrrDenomination;
  onClose: () => void;
  onDone: () => void;
}) {
  const [consumed, setConsumed] = useState<Record<string, string>>(() =>
    Object.fromEntries(fund.boxes.map((box) => [box.id, "0"])),
  );
  const [modes, setModes] = useState<Record<string, Mode>>(() =>
    Object.fromEntries(fund.boxes.map((box) => [box.id, "PROPORTIONAL" as Mode])),
  );
  const [manual, setManual] = useState<Record<string, Record<string, string>>>({});
  const [note, setNote] = useState("");

  const toCanonical = (value: string, assetCode: string) => {
    const clean = cleanNumericValue(value) || "0";
    return assetCode === "IRR" && denomination === "TOMAN"
      ? tomanToRial(clean).toString()
      : clean;
  };
  const toInputUnit = (value: string, assetCode: string) =>
    assetCode === "IRR" && denomination === "TOMAN"
      ? rialToToman(value).toString()
      : value;

  const query = useMemo(
    () =>
      Object.entries(consumed)
        .map(([id, value]) => {
          const assetCode = fund.boxes.find((box) => box.id === id)?.assetCode ?? "IRR";
          return `consumed[${encodeURIComponent(id)}]=${encodeURIComponent(toCanonical(value, assetCode))}`;
        })
        .join("&"),
    [consumed],
  );

  const preview = useQuery({
    queryKey: ["completion-preview", fund.id, query],
    queryFn: () =>
      api.get<{ boxes: PreviewBox[] }>(`/funds/${fund.id}/completion-preview?${query}`),
  });

  const complete = useMutation({
    mutationFn: () =>
      api.post(`/funds/${fund.id}/complete`, {
        note: note.trim() || undefined,
        boxes: (preview.data?.boxes ?? []).map((box) => {
          const mode = modes[box.fundBoxId] ?? "PROPORTIONAL";
          return {
            fundBoxId: box.fundBoxId,
            consumed: toCanonical(consumed[box.fundBoxId] || "0", box.assetCode),
            distribution: mode,
            ...(mode === "MANUAL"
              ? {
                  shares: box.members.map((member) => ({
                    userId: member.userId,
                    amount: toCanonical(
                      manual[box.fundBoxId]?.[member.userId] ??
                        toInputUnit(member.returned, box.assetCode),
                      box.assetCode,
                    ),
                  })),
                }
              : {}),
          };
        }),
      }),
    onSuccess: () => {
      toast.success("صندوق تکمیل شد و باقی‌مانده به باکس‌های شخصی اعضا برگشت.");
      onDone();
      onClose();
    },
    onError: (error) =>
      toast.error(error instanceof FundboxApiError ? error.info.message : "اتمام صندوق انجام نشد."),
  });

  function manualSum(box: PreviewBox) {
    return box.members.reduce(
      (acc, member) =>
        acc.plus(
          q(
            toCanonical(
              manual[box.fundBoxId]?.[member.userId] ??
                toInputUnit(member.returned, box.assetCode),
              box.assetCode,
            ),
          ),
        ),
      ZERO,
    );
  }

  const manualInvalid = (preview.data?.boxes ?? []).some(
    (box) =>
      (modes[box.fundBoxId] ?? "PROPORTIONAL") === "MANUAL" &&
      !manualSum(box).eq(q(box.remainder)),
  );
  const consumedError = (box: PreviewBox) => {
    const value = q(toCanonical(consumed[box.fundBoxId] ?? "0", box.assetCode));
    if (value.gt(q(box.total))) return "مقدار مصرف‌شده نمی‌تواند بیشتر از موجودی باکس باشد.";
    if (exceedsPrecision(value, box.assetCode)) {
      return box.assetCode.startsWith("GOLD")
        ? "برای طلا حداکثر ۴ رقم اعشار مجاز است."
        : box.assetCode === "IRR"
          ? "برای تومان/ریال مقدار اعشاری مجاز نیست."
          : "برای ارز حداکثر ۲ رقم اعشار مجاز است.";
    }
    return null;
  };
  const consumedInvalid = (preview.data?.boxes ?? []).some((box) => consumedError(box) !== null);

  return (
    <Sheet
      open
      onOpenChange={(open) => !open && onClose()}
      title={`اتمام صندوق ${fund.name}`}
      description="مقدار مصرف‌شده هر باکس را مشخص کن. باقی‌مانده به باکس‌های شخصی اعضا برمی‌گردد. این کار قطعی است."
      className="sm:w-[36rem]"
      footer={
        <div className="flex gap-2">
          <Button variant="ghost" className="flex-1" onClick={onClose}>
            انصراف
          </Button>
          <Button
            variant="danger"
            className="flex-1"
            loading={complete.isPending}
            disabled={manualInvalid || consumedInvalid || preview.isLoading || preview.isError}
            onClick={() => complete.mutate()}
          >
            تکمیل قطعی صندوق
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {preview.isError ? (
          <Card className="space-y-3 text-center">
            <p className="text-sm font-semibold">پیش‌نمایش تکمیل صندوق بارگیری نشد.</p>
            <Button size="sm" variant="soft" onClick={() => void preview.refetch()}>
              تلاش دوباره
            </Button>
          </Card>
        ) : preview.isLoading || !preview.data ? (
          <Skeleton className="h-48 rounded-[var(--radius-card)]" />
        ) : (
          preview.data.boxes.map((box) => {
            const mode = modes[box.fundBoxId] ?? "PROPORTIONAL";
            const unit = { denomination, withUnit: true } as const;
            return (
              <Card key={box.fundBoxId} className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle>{box.name}</CardTitle>
                  <span className="num text-sm font-bold" style={{ color: box.color }}>
                    {formatQuantity(box.total, box.assetCode, unit)}
                  </span>
                </div>

                <Field
                  label="مقدار مصرف‌شده"
                  inputMode="decimal"
                  dir="ltr"
                  value={consumed[box.fundBoxId] ?? "0"}
                  onChange={(event) =>
                    setConsumed((current) => ({
                      ...current,
                      [box.fundBoxId]: formatNumericInput(event.target.value),
                    }))
                  }
                  error={consumedError(box)}
                  hint={`باقی‌مانده: ${formatQuantity(box.remainder, box.assetCode, unit)}`}
                  suffix={
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        setConsumed((current) => ({
                          ...current,
                          [box.fundBoxId]: formatNumericInput(toInputUnit(box.total, box.assetCode)),
                        }))
                      }
                    >
                      همه
                    </Button>
                  }
                />

                <div className="flex flex-wrap gap-2">
                  {(["PROPORTIONAL", "MANUAL"] as Mode[]).map((option) => (
                    <Button
                      key={option}
                      size="sm"
                      pill
                      variant={mode === option ? "primary" : "outline"}
                      onClick={() => setModes((current) => ({ ...current, [box.fundBoxId]: option }))}
                    >
                      {option === "PROPORTIONAL" ? "تقسیم به‌نسبت سهم" : "تعیین دستی"}
                    </Button>
                  ))}
                </div>

                <ul className="space-y-2">
                  {box.members.map((member) => (
                    <li key={member.userId} className="rounded-[var(--radius-field)] bg-muted p-3">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold">{member.displayName}</span>
                        <span className="num text-muted-foreground">
                          سهم {formatQuantity(member.share, box.assetCode, unit)} ·{" "}
                          {member.percent}٪
                        </span>
                      </div>
                      {mode === "PROPORTIONAL" ? (
                        <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
                          <span className="num text-danger">
                            مصرف {formatQuantity(member.consumed, box.assetCode, unit)}
                          </span>
                          <span className="num text-success">
                            بازگشت {formatQuantity(member.returned, box.assetCode, unit)}
                          </span>
                        </div>
                      ) : (
                        <input
                          aria-label={`مقدار بازگشتی ${member.displayName}`}
                          inputMode="decimal"
                          dir="ltr"
                          value={
                            manual[box.fundBoxId]?.[member.userId] ??
                            formatNumericInput(toInputUnit(member.returned, box.assetCode))
                          }
                          onChange={(event) =>
                            setManual((current) => ({
                              ...current,
                              [box.fundBoxId]: {
                                ...(current[box.fundBoxId] ?? {}),
                                [member.userId]: formatNumericInput(event.target.value),
                              },
                            }))
                          }
                          className="num mt-2 w-full rounded-[var(--radius-field)] border border-input bg-surface px-3 py-2 text-sm"
                        />
                      )}
                    </li>
                  ))}
                </ul>

                {mode === "MANUAL" ? (
                  <CardMeta
                    className={
                      !manualSum(box).eq(q(box.remainder))
                        ? "font-semibold text-danger"
                        : "text-success"
                    }
                  >
                    مجموع مقادیر دستی باید دقیقاً برابر باقی‌مانده باشد (
                    {formatQuantity(box.remainder, box.assetCode, unit)}).
                  </CardMeta>
                ) : null}
              </Card>
            );
          })
        )}

        <Field
          label="یادداشت (اختیاری)"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="مثلاً هزینه نهایی سفر"
        />
      </div>
    </Sheet>
  );
}

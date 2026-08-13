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

  const query = useMemo(
    () =>
      Object.entries(consumed)
        .map(([id, value]) => `consumed[${encodeURIComponent(id)}]=${encodeURIComponent(value || "0")}`)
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
            consumed: consumed[box.fundBoxId] || "0",
            distribution: mode,
            ...(mode === "MANUAL"
              ? {
                  shares: box.members.map((member) => ({
                    userId: member.userId,
                    amount: manual[box.fundBoxId]?.[member.userId] ?? member.returned,
                  })),
                }
              : {}),
          };
        }),
      }),
    onSuccess: () => {
      toast.success("صندوق تکمیل شد و باقی‌مانده به جعبه‌های شخصی اعضا برگشت.");
      onDone();
      onClose();
    },
    onError: (error) =>
      toast.error(error instanceof FundboxApiError ? error.info.message : "اتمام صندوق انجام نشد."),
  });

  function manualSum(box: PreviewBox) {
    return box.members.reduce(
      (acc, member) =>
        acc + Number((manual[box.fundBoxId]?.[member.userId] ?? member.returned) || "0"),
      0,
    );
  }

  const manualInvalid = (preview.data?.boxes ?? []).some(
    (box) =>
      (modes[box.fundBoxId] ?? "PROPORTIONAL") === "MANUAL" &&
      Math.abs(manualSum(box) - Number(box.remainder)) > 1e-9,
  );

  return (
    <Sheet
      open
      onOpenChange={(open) => !open && onClose()}
      title={`اتمام صندوق ${fund.name}`}
      description="مقدار مصرف‌شده هر جعبه را مشخص کن. باقی‌مانده به جعبه‌های شخصی اعضا برمی‌گردد. این کار قطعی است."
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
            disabled={manualInvalid || preview.isLoading}
            onClick={() => complete.mutate()}
          >
            تکمیل قطعی صندوق
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {preview.isLoading || !preview.data ? (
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
                  value={consumed[box.fundBoxId] ?? "0"}
                  onChange={(event) =>
                    setConsumed((current) => ({ ...current, [box.fundBoxId]: event.target.value }))
                  }
                  hint={`باقی‌مانده: ${formatQuantity(box.remainder, box.assetCode, unit)}`}
                  suffix={
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        setConsumed((current) => ({ ...current, [box.fundBoxId]: box.total }))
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
                          value={manual[box.fundBoxId]?.[member.userId] ?? member.returned}
                          onChange={(event) =>
                            setManual((current) => ({
                              ...current,
                              [box.fundBoxId]: {
                                ...(current[box.fundBoxId] ?? {}),
                                [member.userId]: event.target.value,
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
                      Math.abs(manualSum(box) - Number(box.remainder)) > 1e-9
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

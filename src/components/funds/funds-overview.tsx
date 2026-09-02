"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Boxes, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { EmptyBoxIllustration } from "@/components/illustrations";
import { Button } from "@/components/ui/button";
import { Card, CardMeta, CardTitle, Skeleton } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { api, FundboxApiError } from "@/lib/api-client";
import { COLOR_PALETTE } from "@/lib/assets";
import { formatQuantity, type IrrDenomination } from "@/lib/formatting/number";
import { cleanNumericValue, formatNumericInput } from "@/lib/formatting/number-input";
import { tomanToRial } from "@/lib/quantity";

export interface FundListItem {
  id: string;
  name: string;
  description: string | null;
  color: string;
  status: "ACTIVE" | "CANCELLED" | "COMPLETED";
  targetEnabled?: boolean;
  targetAmount?: string | null;
  targetAssetCode?: string | null;
  isOwner: boolean;
  memberCount: number;
  boxes: { id: string; name: string; assetCode: string; color: string; total: string; myShare: string }[];
}

export const STATUS_LABELS: Record<FundListItem["status"], string> = {
  ACTIVE: "فعال",
  CANCELLED: "لغو شده",
  COMPLETED: "تکمیل شده",
};

export const STATUS_CLASSES: Record<FundListItem["status"], string> = {
  ACTIVE: "bg-success/15 text-success",
  CANCELLED: "bg-danger/15 text-danger",
  COMPLETED: "bg-primary/15 text-primary",
};

export const TARGET_UNITS = [
  { code: "IRR", label: "تومان" },
  { code: "GOLD_18K", label: "طلای ۱۸ عیار (گرم)" },
  { code: "USD", label: "دلار آمریکا" },
  { code: "EUR", label: "یورو" },
  { code: "AED", label: "درهم امارات" },
  { code: "CHF", label: "فرانک سوئیس" },
  { code: "GBP", label: "پوند انگلیس" },
  { code: "CAD", label: "دلار کانادا" },
  { code: "TRY", label: "لیر ترکیه" },
  { code: "AUD", label: "دلار استرالیا" },
  { code: "JPY", label: "ین ژاپن" },
  { code: "CNY", label: "یوان چین" },
] as const;

export function FundsOverview({ denomination }: { denomination: IrrDenomination }) {
  const queryClient = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState<string>(COLOR_PALETTE[0]!);
  const [targetAmount, setTargetAmount] = useState("");
  const [targetAssetCode, setTargetAssetCode] = useState("IRR");
  const [targetSearch, setTargetSearch] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["funds"],
    queryFn: () => api.get<FundListItem[]>("/funds"),
  });

  const create = useMutation({
    mutationFn: () => {
      const cleanTarget = cleanNumericValue(targetAmount);
      const canonicalTarget =
        cleanTarget && targetAssetCode === "IRR" && denomination === "TOMAN"
          ? tomanToRial(cleanTarget).toString()
          : cleanTarget;
      return api.post<{ id: string }>("/funds", {
        name,
        description,
        color,
        targetAmount: canonicalTarget,
        targetAssetCode: targetAmount ? targetAssetCode : "",
      });
    },
    onSuccess: () => {
      toast.success("صندوق ساخته شد. باکس تومان به‌صورت پیش‌فرض اضافه شد.");
      setCreating(false);
      setName("");
      setDescription("");
      setTargetAmount("");
      void queryClient.invalidateQueries({ queryKey: ["funds"] });
    },
    onError: (error) =>
      toast.error(error instanceof FundboxApiError ? error.info.message : "ساخت صندوق انجام نشد."),
  });

  const active = data?.filter((fund) => fund.status === "ACTIVE") ?? [];
  const closed = data?.filter((fund) => fund.status !== "ACTIVE") ?? [];

  return (
    <div className="space-y-5 pt-2">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">صندوق‌ها</h1>
          <p className="mt-0.5 text-xs text-muted-foreground">سرمایه‌گذاری مشترک با سهم شفاف هر عضو</p>
        </div>
        <Button size="sm" onClick={() => setCreating(true)}>
          <Plus className="size-4" aria-hidden />
          صندوق جدید
        </Button>
      </header>

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {[0, 1].map((index) => (
            <Skeleton key={index} className="h-40 rounded-[var(--radius-card)]" />
          ))}
        </div>
      ) : (data?.length ?? 0) === 0 ? (
        <Card className="text-center">
          <EmptyBoxIllustration className="mx-auto h-24 w-auto" />
          <p className="mt-3 text-sm font-semibold">هنوز صندوقی نداری.</p>
          <CardMeta className="mt-1">
            یک صندوق بساز، اعضا را اضافه کن و از باکس‌های شخصی خودت به آن منتقل کن.
          </CardMeta>
        </Card>
      ) : (
        <>
          <FundGrid funds={active} denomination={denomination} />
          {closed.length > 0 ? (
            <section className="space-y-3">
              <h2 className="text-base font-bold">صندوق‌های بسته‌شده</h2>
              <FundGrid funds={closed} denomination={denomination} />
            </section>
          ) : null}
        </>
      )}

      <Sheet
        open={creating}
        onOpenChange={setCreating}
        title="صندوق جدید"
        description="هر صندوق با یک باکس تومان ساخته می‌شود؛ بقیه دارایی‌ها را بعداً اضافه کن."
        footer={
          <div className="flex gap-2">
            <Button variant="ghost" className="flex-1" onClick={() => setCreating(false)}>
              انصراف
            </Button>
            <Button
              className="flex-1"
              loading={create.isPending}
              disabled={name.trim().length === 0}
              onClick={() => create.mutate()}
            >
              ساختن صندوق
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <Field
            label="نام صندوق"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="مثلاً سفر تابستان"
          />
          <Field
            label="توضیح (اختیاری)"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="هدف این صندوق چیست؟"
          />
          <Field
            label="هدف صندوق (اختیاری)"
            value={targetAmount}
            onChange={(event) => setTargetAmount(formatNumericInput(event.target.value))}
            inputMode="decimal"
            dir="ltr"
            placeholder="۱۰۰,۰۰۰,۰۰۰"
            hint="اگر هدفی نداری خالی بگذار؛ صندوق بدون هدف کار می‌کند."
          />
          {targetAmount.length > 0 ? (
            <Field
              label="جست‌وجوی واحد هدف"
              value={targetSearch}
              onChange={(event) => setTargetSearch(event.target.value)}
              placeholder="مثلاً یورو یا EUR"
            />
          ) : null}
          <label className="block space-y-1.5 text-sm font-medium">
            واحد هدف
            <select
              value={targetAssetCode}
              onChange={(event) => setTargetAssetCode(event.target.value)}
              disabled={targetAmount.length === 0}
              className="tap-target w-full rounded-[var(--radius-field)] border border-input bg-surface px-3 py-2.5 text-sm disabled:opacity-50"
            >
              {TARGET_UNITS.filter(
                (unit) =>
                  unit.code === targetAssetCode ||
                  `${unit.label} ${unit.code}`
                    .toLocaleLowerCase("fa")
                    .includes(targetSearch.trim().toLocaleLowerCase("fa")),
              ).map((unit) => (
                <option key={unit.code} value={unit.code}>
                  {unit.code === "IRR"
                    ? denomination === "TOMAN"
                      ? "تومان"
                      : "ریال"
                    : unit.label}
                </option>
              ))}
            </select>
          </label>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">رنگ صندوق</legend>
            <div className="flex flex-wrap gap-2">
              {COLOR_PALETTE.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-label={`رنگ ${option}`}
                  aria-pressed={color === option}
                  onClick={() => setColor(option)}
                  className={`size-9 rounded-full transition-transform ${
                    color === option ? "scale-110 ring-2 ring-ring ring-offset-2" : ""
                  }`}
                  style={{ background: option }}
                />
              ))}
            </div>
          </fieldset>
        </div>
      </Sheet>
    </div>
  );
}

function FundGrid({
  funds,
  denomination,
}: {
  funds: FundListItem[];
  denomination: IrrDenomination;
}) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {funds.map((fund) => (
        <li key={fund.id}>
          <Link href={`/funds/${fund.id}`} className="block focus-visible:outline-none">
            <Card
              className="h-full transition-transform hover:-translate-y-0.5"
              style={{ borderColor: `${fund.color}55` }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden
                    className="grid size-9 place-items-center rounded-[var(--radius-field)]"
                    style={{ background: `${fund.color}22`, color: fund.color }}
                  >
                    <Boxes className="size-4" />
                  </span>
                  <div>
                    <CardTitle>{fund.name}</CardTitle>
                    <CardMeta>
                      {fund.memberCount} عضو{fund.isOwner ? " · مدیر صندوق" : ""}
                    </CardMeta>
                  </div>
                </div>
                <span
                  className={`rounded-[var(--radius-pill)] px-2.5 py-1 text-[0.65rem] font-bold ${STATUS_CLASSES[fund.status]}`}
                >
                  {STATUS_LABELS[fund.status]}
                </span>
              </div>

              <ul className="mt-3 space-y-1.5">
                {fund.boxes.slice(0, 3).map((box) => (
                  <li key={box.id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-muted-foreground">{box.name}</span>
                    <span className="num font-semibold">
                      {formatQuantity(box.total, box.assetCode, { denomination, withUnit: true })}
                    </span>
                  </li>
                ))}
              </ul>

              {fund.targetEnabled && fund.targetAmount && fund.targetAssetCode ? (
                <CardMeta className="num mt-2">
                  هدف:{" "}
                  {formatQuantity(fund.targetAmount, fund.targetAssetCode, {
                    denomination,
                    withUnit: true,
                  })}
                </CardMeta>
              ) : null}
            </Card>
          </Link>
        </li>
      ))}
    </ul>
  );
}

"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { History, Plus, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { BoxCard, type BoxCardData } from "@/components/assets/box-card";
import { AmountSheet } from "@/components/assets/amount-sheet";
import { AddBoxSheet } from "@/components/assets/add-box-sheet";
import { HistoryDialog } from "@/components/assets/history-dialog";
import { PortfolioDonut } from "@/components/charts/portfolio-donut";
import { InstallBanner } from "@/components/pwa/install-banner";
import { EmptyBoxIllustration } from "@/components/illustrations";
import { Button } from "@/components/ui/button";
import { Card, CardMeta, CardTitle, Skeleton } from "@/components/ui/card";
import { api } from "@/lib/api-client";
import { formatAgeFa, formatQuantity, type IrrDenomination } from "@/lib/formatting/number";
import { useOnlineStatus } from "@/hooks/use-online-status";
import { useValuationStore } from "@/stores/valuation-store";

interface DashboardPayload {
  displayAssetCode: string;
  kpis: {
    totalDisplay: string;
    availableDisplay: string;
    investedDisplay: string;
  };
  valuationStatus: "FRESH" | "STALE" | "UNAVAILABLE";
  oldestPriceTime: string | null;
  boxes: BoxCardData[];
  chart: { assetCode: string; name: string; color: string; percent: number; valueRial: string }[];
}

const VALUATION_OPTIONS = ["IRR", "USD", "EUR", "CHF", "GOLD_18K"];

export function AssetsDashboard({
  firstName,
  denomination,
}: {
  firstName: string;
  denomination: IrrDenomination;
}) {
  const online = useOnlineStatus();
  const queryClient = useQueryClient();
  const { displayAssetCode, setDisplayAssetCode } = useValuationStore();
  const [sheet, setSheet] = useState<{ box: BoxCardData; mode: "deposit" | "withdraw" } | null>(
    null,
  );
  const [addBoxOpen, setAddBoxOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["dashboard", displayAssetCode],
    queryFn: () => api.get<DashboardPayload>(`/dashboard?currency=${displayAssetCode}`),
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["dashboard"] });

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">سلام {firstName} 👋</h1>
          <p className="mt-0.5 text-xs text-muted-foreground">دارایی‌های من</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setHistoryOpen(true)}
            className="text-xs"
          >
            <History className="size-4 ms-1" aria-hidden />
            تاریخچه
          </Button>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            نمایش ارزش با
            <select
              value={displayAssetCode}
              onChange={(event) => setDisplayAssetCode(event.target.value)}
              className="tap-target rounded-[var(--radius-field)] border border-input bg-surface px-3 py-1.5 text-sm font-medium text-foreground"
            >
              {VALUATION_OPTIONS.map((code) => (
                <option key={code} value={code}>
                  {code === "IRR"
                    ? denomination === "TOMAN"
                      ? "تومان"
                      : "ریال"
                    : code === "GOLD_18K"
                      ? "طلا"
                      : code}
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>

      {data?.valuationStatus === "STALE" && data.oldestPriceTime ? (
        <p className="flex items-center gap-2 rounded-[var(--radius-field)] bg-warning/15 px-3 py-2 text-xs text-foreground">
          <TriangleAlert className="size-4 shrink-0 text-warning" aria-hidden />
          آخرین قیمت دریافت‌شده مربوط به {formatAgeFa(data.oldestPriceTime)} است.
        </p>
      ) : null}

      <section aria-label="خلاصه دارایی" className="grid gap-3 sm:grid-cols-3">
        {isLoading || !data
          ? [0, 1, 2].map((index) => (
              <Skeleton key={index} className="h-24 rounded-[var(--radius-card)]" />
            ))
          : (
              [
                { label: "کل دارایی", value: data.kpis.totalDisplay, tone: "primary" },
                { label: "قابل استفاده", value: data.kpis.availableDisplay, tone: "accent" },
                { label: "در صندوق‌ها", value: data.kpis.investedDisplay, tone: "gold" },
              ] as const
            ).map((kpi) => (
              <Card key={kpi.label} glass className="animate-rise">
                <CardMeta>{kpi.label}</CardMeta>
                <p className="num mt-1.5 text-xl font-extrabold tracking-tight">
                  {displayAssetCode === "IRR"
                    ? formatQuantity(kpi.value, "IRR", { denomination, withUnit: true })
                    : `${kpi.value} ${displayAssetCode === "GOLD_18K" ? "گرم" : displayAssetCode}`}
                </p>
              </Card>
            ))}
      </section>

      <Card>
        <CardTitle>ترکیب دارایی‌ها</CardTitle>
        <div className="mt-3">
          {isLoading || !data ? (
            <Skeleton className="h-44 rounded-full" />
          ) : (
            <PortfolioDonut segments={data.chart} />
          )}
        </div>
      </Card>

      <InstallBanner />

      <section aria-label="جعبه‌های دارایی" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold">جعبه‌های دارایی</h2>
          <Button size="sm" variant="soft" disabled={!online} onClick={() => setAddBoxOpen(true)}>
            <Plus className="size-4" aria-hidden />
            افزودن دارایی
          </Button>
        </div>

        {isLoading || !data ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <Skeleton key={index} className="h-64 rounded-[var(--radius-card)]" />
            ))}
          </div>
        ) : data.boxes.length === 0 ? (
          <Card className="text-center">
            <EmptyBoxIllustration className="mx-auto h-24 w-auto" />
            <p className="mt-3 text-sm font-semibold">هنوز دارایی دیگری نداری.</p>
            <CardMeta className="mt-1">طلا، دلار، یورو یا ارز موردنظرت را اضافه کن.</CardMeta>
            <Button
              size="sm"
              className="mt-4"
              disabled={!online}
              onClick={() => setAddBoxOpen(true)}
            >
              <Plus className="size-4 ms-1" aria-hidden />
              افزودن دارایی جدید
            </Button>
          </Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.boxes.map((box) => (
              <BoxCard
                key={box.id}
                box={box}
                denomination={denomination}
                disabled={!online}
                onDeposit={() => setSheet({ box, mode: "deposit" })}
                onWithdraw={() => setSheet({ box, mode: "withdraw" })}
                onTransfer={() => toast.info("انتقال به صندوق در بخش صندوق‌ها فعال می‌شود.")}
              />
            ))}
          </div>
        )}
      </section>

      {sheet ? (
        <AmountSheet
          box={sheet.box}
          mode={sheet.mode}
          denomination={denomination}
          onClose={() => setSheet(null)}
          onDone={refresh}
        />
      ) : null}

      <AddBoxSheet
        open={addBoxOpen}
        existingAssetCodes={data?.boxes.map((b) => b.assetCode) ?? []}
        onClose={() => setAddBoxOpen(false)}
        onDone={refresh}
      />

      <HistoryDialog
        open={historyOpen}
        denomination={denomination}
        onClose={() => setHistoryOpen(false)}
      />
    </div>
  );
}

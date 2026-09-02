"use client";

import { useEffect, useState } from "react";
import { History, Activity, AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { api } from "@/lib/api-client";
import {
  formatTransactionDescription,
  formatAuditActionDescription,
} from "@/lib/formatting/transaction";
import { formatAgeFa } from "@/lib/formatting/number";
import { formatJalaliDateTime } from "@/lib/formatting/date";
import type { IrrDenomination } from "@/lib/formatting/number";
import { formatQuantity } from "@/lib/formatting/number";

interface FinancialItem {
  id: string;
  assetCode: string;
  amount: string;
  direction: "IN" | "OUT";
  type: string;
  note: string | null;
  boxName: string | null;
  boxColor: string | null;
  fundId: string | null;
  fundName: string | null;
  actorName: string | null;
  createdAt: string;
}

interface ActivityItem {
  id: string;
  action: string;
  meta: Record<string, unknown> | null;
  createdAt: string;
}

export function HistoryDialog({
  open,
  denomination,
  onClose,
}: {
  open: boolean;
  denomination: IrrDenomination;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"financial" | "activity">("financial");

  // Financial state
  const [financialItems, setFinancialItems] = useState<FinancialItem[]>([]);
  const [finLoading, setFinLoading] = useState(false);
  const [finError, setFinError] = useState<string | null>(null);
  const [finPage, setFinPage] = useState(1);
  const [finHasMore, setFinHasMore] = useState(false);

  // Activity state
  const [activityItems, setActivityItems] = useState<ActivityItem[]>([]);
  const [actLoading, setActLoading] = useState(false);
  const [actError, setActError] = useState<string | null>(null);
  const [actPage, setActPage] = useState(1);
  const [actHasMore, setActHasMore] = useState(false);

  async function fetchFinancial(page = 1) {
    setFinLoading(true);
    setFinError(null);
    try {
      const res = await api.get<{
        items: FinancialItem[];
        hasMore: boolean;
      }>(`/assets/history?page=${page}&pageSize=15`);
      if (page === 1) {
        setFinancialItems(res.items);
      } else {
        setFinancialItems((prev) => [...prev, ...res.items]);
      }
      setFinHasMore(res.hasMore);
      setFinPage(page);
    } catch {
      setFinError("خطا در دریافت تاریخچه مالی. لطفاً مجدداً تلاش کنید.");
    } finally {
      setFinLoading(false);
    }
  }

  async function fetchActivity(page = 1) {
    setActLoading(true);
    setActError(null);
    try {
      const res = await api.get<{
        items: ActivityItem[];
        hasMore: boolean;
      }>(`/assets/activities?page=${page}&pageSize=15`);
      if (page === 1) {
        setActivityItems(res.items);
      } else {
        setActivityItems((prev) => [...prev, ...res.items]);
      }
      setActHasMore(res.hasMore);
      setActPage(page);
    } catch {
      setActError("خطا در دریافت تاریخچه فعالیت‌ها. لطفاً مجدداً تلاش کنید.");
    } finally {
      setActLoading(false);
    }
  }

  useEffect(() => {
    if (open) {
      if (tab === "financial") {
        fetchFinancial(1);
      } else {
        fetchActivity(1);
      }
    }
  }, [open, tab]);

  if (!open) return null;

  return (
    <Sheet
      open={open}
      onOpenChange={(val) => !val && onClose()}
      title="تاریخچه تراکنش‌ها و فعالیت‌ها"
      description="مشاهده سوابق مالی و تغییرات باکس‌ها و صندوق‌ها"
    >
      {/* Tab Switcher */}
      <div className="mb-4 flex rounded-lg bg-muted p-1 text-xs font-semibold">
        <button
          type="button"
          onClick={() => setTab("financial")}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-2 transition-all ${
            tab === "financial"
              ? "bg-surface text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <History className="h-3.5 w-3.5" />
          <span>تاریخچه مالی</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("activity")}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-2 transition-all ${
            tab === "activity"
              ? "bg-surface text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Activity className="h-3.5 w-3.5" />
          <span>تاریخچه فعالیت‌ها</span>
        </button>
      </div>

      {/* Tab 1: Financial History */}
      {tab === "financial" ? (
        <div className="space-y-3">
          {finLoading && financialItems.length === 0 ? (
            <div className="space-y-2 py-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-16 w-full animate-pulse rounded-lg bg-muted" />
              ))}
            </div>
          ) : finError ? (
            <div className="rounded-xl border border-danger/20 bg-danger/5 p-4 text-center">
              <AlertCircle className="mx-auto h-6 w-6 text-danger" />
              <p className="mt-2 text-xs font-medium text-foreground">{finError}</p>
              <Button variant="soft" size="sm" className="mt-3" onClick={() => fetchFinancial(1)}>
                <RefreshCw className="ms-1 h-3.5 w-3.5" />
                تلاش مجدد
              </Button>
            </div>
          ) : financialItems.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              هنوز هیچ تراکنش مالی ثبت نشده است.
            </div>
          ) : (
            <div className="space-y-2">
              {financialItems.map((item) => {
                const isInc = item.direction === "IN";
                const desc = formatTransactionDescription(item, { denomination });

                return (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-border/50 bg-card p-3 transition-colors"
                  >
                    <div className="flex items-start gap-2.5">
                      <div
                        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          isInc
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {isInc ? "↑" : "↓"}
                      </div>
                      <div>
                        <p className="text-xs font-medium text-foreground leading-relaxed">
                          {desc}
                        </p>
                        <p className="mt-0.5 text-[10px] text-muted-foreground">
                          {formatJalaliDateTime(item.createdAt)} · {formatAgeFa(item.createdAt)}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`num shrink-0 text-xs font-extrabold ${
                        isInc ? "text-success" : "text-danger"
                      }`}
                    >
                      {isInc ? "+" : "−"}
                      {formatQuantity(item.amount, item.assetCode, {
                        denomination,
                        withUnit: true,
                      })}
                    </span>
                  </div>
                );
              })}

              {finHasMore ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full text-xs"
                  loading={finLoading}
                  onClick={() => fetchFinancial(finPage + 1)}
                >
                  مشاهده بیشتر
                </Button>
              ) : null}
            </div>
          )}
        </div>
      ) : (
        /* Tab 2: Activity History */
        <div className="space-y-3">
          {actLoading && activityItems.length === 0 ? (
            <div className="space-y-2 py-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-14 w-full animate-pulse rounded-lg bg-muted" />
              ))}
            </div>
          ) : actError ? (
            <div className="rounded-xl border border-danger/20 bg-danger/5 p-4 text-center">
              <AlertCircle className="mx-auto h-6 w-6 text-danger" />
              <p className="mt-2 text-xs font-medium text-foreground">{actError}</p>
              <Button variant="soft" size="sm" className="mt-3" onClick={() => fetchActivity(1)}>
                <RefreshCw className="ms-1 h-3.5 w-3.5" />
                تلاش مجدد
              </Button>
            </div>
          ) : activityItems.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              هنوز هیچ فعالیتی ثبت نشده است.
            </div>
          ) : (
            <div className="space-y-2">
              {activityItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-xl border border-border/50 bg-card p-3 text-xs"
                >
                  <div>
                    <p className="font-medium text-foreground">
                      {formatAuditActionDescription(item.action, item.meta)}
                    </p>
                    <p className="mt-0.5 text-[10px] text-muted-foreground">
                      {formatJalaliDateTime(item.createdAt)} · {formatAgeFa(item.createdAt)}
                    </p>
                  </div>
                </div>
              ))}

              {actHasMore ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full text-xs"
                  loading={actLoading}
                  onClick={() => fetchActivity(actPage + 1)}
                >
                  مشاهده بیشتر
                </Button>
              ) : null}
            </div>
          )}
        </div>
      )}
    </Sheet>
  );
}

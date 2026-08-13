"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardMeta, Skeleton } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyBoxIllustration } from "@/components/illustrations";
import { api } from "@/lib/api-client";
import { formatJalaliDateTime } from "@/lib/formatting/date";
import { formatQuantity, type IrrDenomination } from "@/lib/formatting/number";

interface FinancialItem {
  id: string;
  assetCode: string;
  amount: string;
  direction: "IN" | "OUT";
  type: string;
  note: string | null;
  boxName: string | null;
  boxColor: string | null;
  createdAt: string;
}

interface ActivityItem {
  id: string;
  action: string;
  meta: Record<string, unknown> | null;
  createdAt: string;
}

interface Page<T> {
  page: number;
  hasMore: boolean;
  items: T[];
}

const TYPE_LABELS: Record<string, string> = {
  DEPOSIT: "واریز",
  WITHDRAW: "برداشت",
  FUND_CONTRIBUTION: "انتقال به صندوق",
  FUND_WITHDRAWAL: "برگشت از صندوق",
  FUND_RETURN_FUND_CANCELLED: "بازگشت به دلیل لغو صندوق",
  FUND_RETURN_FUND_COMPLETED: "بازگشت پس از اتمام صندوق",
  FUND_CONSUMPTION: "مصرف در صندوق",
  FUND_REDISTRIBUTION: "بازتوزیع بین اعضا",
};

const ACTION_LABELS: Record<string, string> = {
  BOX_CREATED: "ساخت جعبه دارایی",
  BOX_RENAMED: "تغییر نام جعبه",
  BOX_RECOLORED: "تغییر رنگ جعبه",
  BOX_DELETED: "حذف جعبه",
  BOXES_REORDERED: "مرتب‌سازی جعبه‌ها",
  PROFILE_UPDATED: "به‌روزرسانی پروفایل",
  PASSWORD_CHANGED: "تغییر رمز عبور",
  FUND_CREATED: "ساخت صندوق",
  MEMBER_ADDED: "افزودن عضو به صندوق",
  FUND_CANCELLED: "لغو صندوق",
  FUND_COMPLETED: "اتمام صندوق",
};

export function HistoryView({ denomination }: { denomination: IrrDenomination }) {
  const [financialPage, setFinancialPage] = useState(1);
  const [activityPage, setActivityPage] = useState(1);
  const [assetCode, setAssetCode] = useState("");
  const [type, setType] = useState("");

  const financial = useQuery({
    queryKey: ["history", financialPage, assetCode, type],
    queryFn: () =>
      api.get<Page<FinancialItem>>(
        `/assets/history?page=${financialPage}${assetCode ? `&assetCode=${assetCode}` : ""}${
          type ? `&type=${type}` : ""
        }`,
      ),
  });

  const activity = useQuery({
    queryKey: ["activities", activityPage],
    queryFn: () => api.get<Page<ActivityItem>>(`/assets/activities?page=${activityPage}`),
  });

  return (
    <div className="space-y-4 pt-2">
      <h1 className="text-2xl font-extrabold tracking-tight">تاریخچه</h1>

      <Tabs defaultValue="financial">
        <TabsList>
          <TabsTrigger value="financial">مالی</TabsTrigger>
          <TabsTrigger value="activity">فعالیت‌ها</TabsTrigger>
        </TabsList>

        <TabsContent value="financial" className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="فیلتر دارایی"
              value={assetCode}
              onChange={(event) => {
                setAssetCode(event.target.value);
                setFinancialPage(1);
              }}
              className="tap-target rounded-[var(--radius-field)] border border-input bg-surface px-3 py-1.5 text-sm"
            >
              <option value="">همه دارایی‌ها</option>
              <option value="IRR">تومان / ریال</option>
              <option value="GOLD_18K">طلای ۱۸</option>
              <option value="GOLD_24K">طلای ۲۴</option>
              <option value="USD">دلار</option>
              <option value="EUR">یورو</option>
            </select>
            <select
              aria-label="فیلتر نوع تراکنش"
              value={type}
              onChange={(event) => {
                setType(event.target.value);
                setFinancialPage(1);
              }}
              className="tap-target rounded-[var(--radius-field)] border border-input bg-surface px-3 py-1.5 text-sm"
            >
              <option value="">همه تراکنش‌ها</option>
              {Object.entries(TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          {financial.isLoading ? (
            <Skeleton className="h-40 rounded-[var(--radius-card)]" />
          ) : !financial.data || financial.data.items.length === 0 ? (
            <Card className="text-center">
              <EmptyBoxIllustration className="mx-auto h-20 w-auto" />
              <p className="mt-3 text-sm font-semibold">تراکنشی با این فیلترها پیدا نشد.</p>
            </Card>
          ) : (
            <ul className="space-y-2">
              {financial.data.items.map((item) => (
                <li key={item.id}>
                  <Card className="flex items-center gap-3 p-3.5">
                    <span
                      aria-hidden
                      className="grid size-9 shrink-0 place-items-center rounded-full"
                      style={{ background: `${item.boxColor ?? "#888"}22`, color: item.boxColor ?? undefined }}
                    >
                      {item.direction === "IN" ? (
                        <ArrowDownLeft className="size-4" />
                      ) : (
                        <ArrowUpRight className="size-4" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">
                        {TYPE_LABELS[item.type] ?? item.type}
                        {item.boxName ? ` · ${item.boxName}` : ""}
                      </p>
                      <CardMeta className="num">{formatJalaliDateTime(item.createdAt)}</CardMeta>
                      {item.note ? <CardMeta className="truncate">{item.note}</CardMeta> : null}
                    </div>
                    <p
                      className={`num shrink-0 text-sm font-extrabold ${
                        item.direction === "IN" ? "text-success" : "text-danger"
                      }`}
                    >
                      {item.direction === "IN" ? "+" : "−"}
                      {formatQuantity(item.amount, item.assetCode, {
                        denomination,
                        withUnit: true,
                      })}
                    </p>
                  </Card>
                </li>
              ))}
            </ul>
          )}

          <Pager
            page={financialPage}
            hasMore={financial.data?.hasMore ?? false}
            onChange={setFinancialPage}
          />
        </TabsContent>

        <TabsContent value="activity" className="space-y-3">
          {activity.isLoading ? (
            <Skeleton className="h-40 rounded-[var(--radius-card)]" />
          ) : !activity.data || activity.data.items.length === 0 ? (
            <Card className="text-center text-sm font-semibold">فعالیتی ثبت نشده است.</Card>
          ) : (
            <ul className="space-y-2">
              {activity.data.items.map((item) => (
                <li key={item.id}>
                  <Card className="p-3.5">
                    <p className="text-sm font-semibold">
                      {ACTION_LABELS[item.action] ?? item.action}
                    </p>
                    <CardMeta className="num">{formatJalaliDateTime(item.createdAt)}</CardMeta>
                  </Card>
                </li>
              ))}
            </ul>
          )}
          <Pager
            page={activityPage}
            hasMore={activity.data?.hasMore ?? false}
            onChange={setActivityPage}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Pager({
  page,
  hasMore,
  onChange,
}: {
  page: number;
  hasMore: boolean;
  onChange: (page: number) => void;
}) {
  if (page === 1 && !hasMore) return null;
  return (
    <div className="flex items-center justify-between">
      <Button variant="outline" size="sm" disabled={page === 1} onClick={() => onChange(page - 1)}>
        جدیدتر
      </Button>
      <span className="num text-xs text-muted-foreground">صفحه {page}</span>
      <Button variant="outline" size="sm" disabled={!hasMore} onClick={() => onChange(page + 1)}>
        قدیمی‌تر
      </Button>
    </div>
  );
}

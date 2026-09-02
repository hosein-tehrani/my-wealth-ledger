"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDownLeft, ArrowUpRight, Ban, CheckCircle2, Plus, UserPlus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { CompletionSheet } from "@/components/funds/completion-sheet";
import { STATUS_CLASSES, STATUS_LABELS } from "@/components/funds/funds-overview";
import { Button } from "@/components/ui/button";
import { Card, CardMeta, CardTitle, Skeleton } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api, FundboxApiError } from "@/lib/api-client";
import { formatJalaliDateTime } from "@/lib/formatting/date";
import { cleanNumericValue, formatNumericInput } from "@/lib/formatting/number-input";
import { formatQuantity, type IrrDenomination } from "@/lib/formatting/number";
import { formatTransactionDescription } from "@/lib/formatting/transaction";
import { TARGET_UNITS } from "@/components/funds/funds-overview";
import { exceedsPrecision, q, rialToToman, tomanToRial } from "@/lib/quantity";

export interface FundDetail {
  id: string;
  name: string;
  description: string | null;
  color: string;
  status: "ACTIVE" | "CANCELLED" | "COMPLETED";
  isOwner: boolean;
  ownerName: string;
  members: { userId: string; displayName: string; role: "OWNER" | "MEMBER" }[];
  boxes: {
    id: string;
    name: string;
    assetCode: string;
    color: string;
    total: string;
    myShare: string;
    shares: { userId: string; displayName: string; amount: string; percent: number }[];
  }[];
  target: {
    targetAmount: string;
    targetAssetCode: string;
    currentValue: string | null;
    percent: number | null;
    unavailable: boolean;
  } | null;
  valuation: {
    assetCode: string;
    currentValue: string | null;
    status: "FRESH" | "STALE" | "UNAVAILABLE";
    priceTime: string | null;
  };
  transactions: {
    id: string;
    assetCode: string;
    amount: string;
    direction: "IN" | "OUT";
    type: string;
    note: string | null;
    actorName: string;
    createdAt: string;
  }[];
}

type MoneyMode = "contribute" | "withdraw";

interface PersonalBox {
  id: string;
  name: string;
  assetCode: string;
  available: string;
}

interface CatalogItem {
  assetCode: string;
  labelFa: string;
  enabled?: boolean;
}

const NEW_ASSET = "__new__";

const ASSET_LABELS: Record<string, string> = {
  IRR: "تومان",
  USD: "دلار آمریکا",
  EUR: "یورو",
  CHF: "فرانک سوئیس",
  GBP: "پوند انگلیس",
  AED: "درهم امارات",
  GOLD_18K: "طلای ۱۸ عیار (گرم)",
};

const assetLabel = (code: string) => ASSET_LABELS[code] ?? code;

export function FundDetailView({
  fundId,
  denomination,
}: {
  fundId: string;
  denomination: IrrDenomination;
}) {
  const queryClient = useQueryClient();
  const [money, setMoney] = useState<{ boxId: string; mode: MoneyMode } | null>(null);
  const [amount, setAmount] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [addingMember, setAddingMember] = useState(false);
  const [addingBox, setAddingBox] = useState(false);
  const [assetCode, setAssetCode] = useState("USD");
  const [newAssetCode, setNewAssetCode] = useState("IRR");
  const [completing, setCompleting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [displayAssetCode, setDisplayAssetCode] = useState("IRR");
  const [assetSearch, setAssetSearch] = useState("");

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["fund", fundId, displayAssetCode],
    queryFn: () => api.get<FundDetail>(`/funds/${fundId}?currency=${displayAssetCode}`),
  });

  // Availability is validated in the UI too, so members get instant feedback
  // instead of a server error (the backend stays the source of truth).
  const { data: personalBoxes, isLoading: personalBoxesLoading } = useQuery({
    queryKey: ["boxes"],
    queryFn: () => api.get<PersonalBox[]>("/assets/boxes"),
  });
  const { data: catalog = [] } = useQuery({
    queryKey: ["asset-catalog"],
    queryFn: () => api.get<CatalogItem[]>("/assets/catalog"),
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["fund", fundId] });
    void queryClient.invalidateQueries({ queryKey: ["funds"] });
    void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  };

  const fail = (error: unknown, fallback: string) =>
    toast.error(error instanceof FundboxApiError ? error.info.message : fallback);

  const move = useMutation({
    mutationFn: () => {
      const cleanAmount = cleanNumericValue(amount);
      const canonicalAmount =
        activeBox?.assetCode === "IRR" && denomination === "TOMAN"
          ? tomanToRial(cleanAmount).toString()
          : cleanAmount;
      return api.post(`/funds/${fundId}/${money!.mode === "contribute" ? "contribute" : "withdraw"}`, {
        fundBoxId: money!.boxId === NEW_ASSET ? undefined : money!.boxId,
        assetCode: money!.boxId === NEW_ASSET ? newAssetCode : undefined,
        amount: canonicalAmount,
      });
    },
    onSuccess: () => {
      toast.success("انجام شد.");
      setMoney(null);
      setAmount("");
      refresh();
    },
    onError: (error) => fail(error, "این جابه‌جایی انجام نشد."),
  });

  const addMember = useMutation({
    mutationFn: () => api.post(`/funds/${fundId}/members`, { identifier }),
    onSuccess: () => {
      toast.success("عضو جدید اضافه شد.");
      setAddingMember(false);
      setIdentifier("");
      refresh();
    },
    onError: (error) => fail(error, "افزودن عضو انجام نشد."),
  });

  const addBox = useMutation({
    mutationFn: (code: string) => api.post(`/funds/${fundId}/boxes`, { assetCode: code }),
    onSuccess: () => {
      toast.success("باکس دارایی به صندوق اضافه شد.");
      setAddingBox(false);
      refresh();
    },
    onError: (error) => fail(error, "افزودن باکس انجام نشد."),
  });

  const createPersonalBox = useMutation({
    mutationFn: () => api.post("/assets/boxes", { assetCode: activeBox!.assetCode }),
    onSuccess: () => {
      toast.success(`باکس ${assetLabel(activeBox!.assetCode)} ساخته شد.`);
      void queryClient.invalidateQueries({ queryKey: ["boxes"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => fail(error, "ساخت باکس انجام نشد."),
  });

  const cancelFund = useMutation({
    mutationFn: () => api.post(`/funds/${fundId}/cancel`, {}),
    onSuccess: () => {
      toast.success("صندوق لغو شد و دارایی هر عضو به باکس شخصی‌اش برگشت.");
      setCancelling(false);
      refresh();
    },
    onError: (error) => fail(error, "لغو صندوق انجام نشد."),
  });

  if (isLoading) return <Skeleton className="mt-4 h-64 rounded-[var(--radius-card)]" />;

  if (isError || !data) {
    return (
      <Card className="mt-4 space-y-3 text-center">
        <p className="text-sm font-semibold">اطلاعات این صندوق بارگیری نشد.</p>
        <Button size="sm" variant="soft" onClick={() => void refetch()}>
          تلاش دوباره
        </Button>
      </Card>
    );
  }

  const readOnly = data.status !== "ACTIVE";
  const isNewAsset = money?.boxId === NEW_ASSET;
  const activeBox = isNewAsset
    ? {
        id: NEW_ASSET,
        name: assetLabel(newAssetCode),
        assetCode: newAssetCode,
        color: data.color,
        myShare: "0",
      }
    : data.boxes.find((box) => box.id === money?.boxId);

  const sourceBox = activeBox
    ? personalBoxes?.find((box) => box.assetCode === activeBox.assetCode)
    : undefined;
  const missingSource =
    money?.mode === "contribute" && !personalBoxesLoading && !sourceBox;
  const availableSource = sourceBox?.available ?? "0";
  const noAvailable = money?.mode === "contribute" && Boolean(sourceBox) && q(availableSource).lte(0);
  const limit =
    money?.mode === "withdraw" ? (activeBox?.myShare ?? "0") : availableSource;
  const cleanAmount = cleanNumericValue(amount) || "0";
  const typedCanonical =
    activeBox?.assetCode === "IRR" && denomination === "TOMAN"
      ? tomanToRial(cleanAmount)
      : q(cleanAmount);
  const inputLimit =
    activeBox?.assetCode === "IRR" && denomination === "TOMAN"
      ? rialToToman(limit).toString()
      : limit;
  const amountError =
    amount.trim().length === 0
      ? null
      : typedCanonical.lte(0)
        ? "مقدار باید بزرگ‌تر از صفر باشد."
        : activeBox && exceedsPrecision(typedCanonical, activeBox.assetCode)
          ? activeBox.assetCode.startsWith("GOLD")
            ? "برای طلا حداکثر ۴ رقم اعشار مجاز است."
            : activeBox.assetCode === "IRR"
              ? "برای تومان/ریال مقدار اعشاری مجاز نیست."
              : "برای ارز حداکثر ۲ رقم اعشار مجاز است."
        : typedCanonical.gt(q(limit))
          ? money?.mode === "withdraw"
            ? "بیشتر از سهم خودت نمی‌توانی برداشت کنی."
            : "مقدار وارد شده بیشتر از موجودی قابل استفاده باکس شماست."
          : null;
  const availableFundAssets = catalog.filter(
    (item) =>
      !data.boxes.some((box) => box.assetCode === item.assetCode) &&
      `${item.labelFa} ${item.assetCode}`.toLocaleLowerCase("fa").includes(assetSearch.toLocaleLowerCase("fa")),
  );
  const selectedFundAssetCode = availableFundAssets.some((item) => item.assetCode === assetCode)
    ? assetCode
    : (availableFundAssets[0]?.assetCode ?? "");
  const remainingTarget =
    data.target?.currentValue === null
      ? null
      : data.target
        ? q(data.target.targetAmount).gt(q(data.target.currentValue))
          ? q(data.target.targetAmount).minus(q(data.target.currentValue)).toString()
          : "0"
        : null;

  return (
    <div className="space-y-5 pt-2">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-extrabold tracking-tight">{data.name}</h1>
          <span
            className={`rounded-[var(--radius-pill)] px-2.5 py-1 text-[0.65rem] font-bold ${STATUS_CLASSES[data.status]}`}
          >
            {STATUS_LABELS[data.status]}
          </span>
        </div>
        <CardMeta>
          مدیر: {data.ownerName} · {data.members.length} عضو
          {data.description ? ` · ${data.description}` : ""}
        </CardMeta>
        {readOnly ? (
          <p className="rounded-[var(--radius-field)] bg-muted px-3 py-2 text-xs">
            این صندوق بسته شده است و فقط برای مشاهده تاریخچه در دسترس است.
          </p>
        ) : null}
      </header>

      {data.target ? (
        <Card className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <CardTitle>هدف صندوق</CardTitle>
            <span className="num text-sm font-extrabold">
              {formatQuantity(data.target.targetAmount, data.target.targetAssetCode, {
                denomination,
                withUnit: true,
              })}
            </span>
          </div>
          {data.target.currentValue === null ? (
            <CardMeta>قیمت لحظه‌ای در دسترس نیست، درصد پیشرفت فعلاً محاسبه نمی‌شود.</CardMeta>
          ) : (
            <>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.min(data.target.percent ?? 0, 100)}%`,
                    background: data.color,
                  }}
                />
              </div>
              <CardMeta className="num">
                ارزش فعلی صندوق:{" "}
                {formatQuantity(data.target.currentValue, data.target.targetAssetCode, {
                  denomination,
                  withUnit: true,
                })}{" "}
                · {data.target.percent}٪ از هدف
                {data.target.unavailable ? " (بخشی از دارایی‌ها بدون قیمت)" : ""}
              </CardMeta>
              <CardMeta className="num">
                باقی‌مانده تا هدف: {formatQuantity(remainingTarget ?? "0", data.target.targetAssetCode, {
                  denomination,
                  withUnit: true,
                })}
              </CardMeta>
            </>
          )}
        </Card>
      ) : (
        <Card className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>ارزش فعلی صندوق</CardTitle>
            <select
              aria-label="واحد نمایش ارزش صندوق"
              value={displayAssetCode}
              onChange={(event) => setDisplayAssetCode(event.target.value)}
              className="tap-target rounded-[var(--radius-field)] border border-input bg-surface px-3 py-2 text-sm"
            >
              {TARGET_UNITS.map((unit) => (
                <option key={unit.code} value={unit.code}>
                  {unit.code === "IRR"
                    ? denomination === "TOMAN"
                      ? "تومان"
                      : "ریال"
                    : unit.label}
                </option>
              ))}
            </select>
          </div>
          {data.valuation.currentValue === null ? (
            <CardMeta>به‌دلیل در دسترس نبودن قیمت، ارزش فعلی قابل محاسبه نیست.</CardMeta>
          ) : (
            <p className="num text-xl font-extrabold">
              {formatQuantity(data.valuation.currentValue, data.valuation.assetCode, {
                denomination,
                withUnit: true,
              })}
            </p>
          )}
        </Card>
      )}

      {!readOnly ? (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="soft" onClick={() => setMoney({ boxId: NEW_ASSET, mode: "contribute" })}>
            <ArrowUpRight className="size-4" aria-hidden />
            انتقال دارایی دیگر
          </Button>
          {data.isOwner ? (
            <>
              <Button size="sm" variant="soft" onClick={() => setAddingMember(true)}>
                <UserPlus className="size-4" aria-hidden />
                افزودن عضو
              </Button>
              <Button size="sm" variant="soft" onClick={() => setAddingBox(true)}>
                <Plus className="size-4" aria-hidden />
                افزودن باکس
              </Button>
              <Button size="sm" variant="accent" onClick={() => setCompleting(true)}>
                <CheckCircle2 className="size-4" aria-hidden />
                اتمام صندوق
              </Button>
              <Button size="sm" variant="danger" onClick={() => setCancelling(true)}>
                <Ban className="size-4" aria-hidden />
                لغو صندوق
              </Button>
            </>
          ) : null}
        </div>
      ) : null}

      <Tabs defaultValue="boxes">
        <TabsList>
          <TabsTrigger value="boxes">باکس‌ها</TabsTrigger>
          <TabsTrigger value="members">اعضا</TabsTrigger>
          <TabsTrigger value="activity">تاریخچه</TabsTrigger>
        </TabsList>

        <TabsContent value="boxes" className="grid gap-3 sm:grid-cols-2">
          {data.boxes.map((box) => {
            const unit = { denomination, withUnit: true } as const;
            return (
              <Card key={box.id} className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle>{box.name}</CardTitle>
                  <span className="num font-bold" style={{ color: box.color }}>
                    {formatQuantity(box.total, box.assetCode, unit)}
                  </span>
                </div>
                <CardMeta className="num">
                  سهم من: {formatQuantity(box.myShare, box.assetCode, unit)}
                </CardMeta>
                <ul className="space-y-1.5">
                  {box.shares.map((share) => (
                    <li key={share.userId} className="text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span>{share.displayName}</span>
                        <span className="num text-muted-foreground">
                          {formatQuantity(share.amount, box.assetCode, unit)} · {share.percent}٪
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${share.percent}%`, background: box.color }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
                {!readOnly ? (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      className="flex-1"
                      onClick={() => setMoney({ boxId: box.id, mode: "contribute" })}
                    >
                      <ArrowUpRight className="size-4" aria-hidden />
                      انتقال به صندوق
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={() => setMoney({ boxId: box.id, mode: "withdraw" })}
                    >
                      <ArrowDownLeft className="size-4" aria-hidden />
                      برداشت سهم من
                    </Button>
                  </div>
                ) : null}
              </Card>
            );
          })}
        </TabsContent>

        <TabsContent value="members">
          <ul className="space-y-2">
            {data.members.map((member) => (
              <li key={member.userId}>
                <Card className="flex items-center justify-between gap-2 p-3.5">
                  <span className="text-sm font-semibold">{member.displayName}</span>
                  <CardMeta>{member.role === "OWNER" ? "مدیر صندوق" : "عضو"}</CardMeta>
                </Card>
              </li>
            ))}
          </ul>
        </TabsContent>

        <TabsContent value="activity">
          {data.transactions.length === 0 ? (
            <Card className="text-center text-sm font-semibold">هنوز تراکنشی ثبت نشده است.</Card>
          ) : (
            <ul className="space-y-2">
              {data.transactions.map((item) => (
                <li key={item.id}>
                  <Card className="flex items-center justify-between gap-3 p-3.5">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">
                        {formatTransactionDescription(
                          {
                            type: item.type,
                            direction: item.direction,
                            amount: item.amount,
                            assetCode: item.assetCode,
                            fundName: data.name,
                            actorName: item.actorName,
                            note: item.note,
                          },
                          { denomination },
                        )}
                      </p>
                      <CardMeta className="num">{formatJalaliDateTime(item.createdAt)}</CardMeta>
                    </div>
                    <span
                      className={`num shrink-0 text-sm font-extrabold ${
                        item.direction === "IN" ? "text-success" : "text-danger"
                      }`}
                    >
                      {item.direction === "IN" ? "+" : "−"}
                      {formatQuantity(item.amount, item.assetCode, {
                        denomination,
                        withUnit: true,
                      })}
                    </span>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
      </Tabs>

      {/* Contribute / withdraw */}
      {money && activeBox ? (
        <Sheet
          open
          onOpenChange={(open) => !open && setMoney(null)}
          title={`${money.mode === "contribute" ? "انتقال به" : "برداشت از"} ${activeBox.name}`}
          description={
            money.mode === "contribute"
              ? "از موجودی قابل استفاده باکس شخصی‌ات به این صندوق منتقل می‌شود."
              : "فقط می‌توانی از سهم خودت برداشت کنی."
          }
          footer={
            <div className="flex gap-2">
              <Button variant="ghost" className="flex-1" onClick={() => setMoney(null)}>
                انصراف
              </Button>
              <Button
                className="flex-1"
                loading={move.isPending}
                disabled={
                  personalBoxesLoading ||
                  amount.trim().length === 0 ||
                  amountError !== null ||
                  noAvailable ||
                  missingSource
                }
                onClick={() => move.mutate()}
              >
                تأیید
              </Button>
            </div>
          }
        >
          <div className="space-y-3">
            {isNewAsset ? (
              <label className="block space-y-1.5 text-sm font-medium">
                دارایی
                <select
                  value={newAssetCode}
                  onChange={(event) => {
                    setNewAssetCode(event.target.value);
                    setAmount("");
                  }}
                  className="tap-target w-full rounded-[var(--radius-field)] border border-input bg-surface px-3 py-2.5 text-sm"
                >
                  {catalog.map((item) => (
                      <option key={item.assetCode} value={item.assetCode}>
                        {item.labelFa}
                      </option>
                    ))}
                </select>
              </label>
            ) : null}

            {personalBoxesLoading ? (
              <Skeleton className="h-20 rounded-[var(--radius-field)]" />
            ) : missingSource ? (
              <div className="space-y-3 rounded-[var(--radius-field)] bg-warning/15 px-3 py-3 text-xs font-medium">
                <p>این باکس در دارایی‌های شما تعریف نشده است.</p>
                <Button
                  type="button"
                  size="sm"
                  variant="soft"
                  loading={createPersonalBox.isPending}
                  onClick={() => createPersonalBox.mutate()}
                >
                  ایجاد باکس {assetLabel(activeBox.assetCode)}
                </Button>
              </div>
            ) : noAvailable ? (
              <p className="rounded-[var(--radius-field)] bg-warning/15 px-3 py-2 text-xs font-medium">
                شما موجودی قابل استفاده در این باکس ندارید.
              </p>
            ) : (
              <Field
                label="مقدار"
                inputMode="decimal"
                dir="ltr"
                value={amount}
                error={amountError}
                onChange={(event) => setAmount(formatNumericInput(event.target.value))}
                hint={
                  money.mode === "withdraw"
                    ? `سهم من: ${formatQuantity(activeBox.myShare, activeBox.assetCode, { denomination, withUnit: true })}`
                    : `قابل استفاده: ${formatQuantity(availableSource, activeBox.assetCode, { denomination, withUnit: true })}`
                }
                suffix={
                  <button
                    type="button"
                    className="rounded-[var(--radius-pill)] bg-muted px-2.5 py-1 text-xs font-bold"
                    onClick={() => setAmount(formatNumericInput(inputLimit))}
                  >
                    همه
                  </button>
                }
              />
            )}
          </div>
        </Sheet>
      ) : null}

      {/* Add member */}
      <Sheet
        open={addingMember}
        onOpenChange={setAddingMember}
        title="افزودن عضو"
        description="نام کاربری، ایمیل یا شماره موبایل عضو را وارد کن."
        footer={
          <Button
            className="w-full"
            loading={addMember.isPending}
            disabled={identifier.trim().length < 3}
            onClick={() => addMember.mutate()}
          >
            افزودن
          </Button>
        }
      >
        <Field
          label="شناسه کاربر"
          value={identifier}
          onChange={(event) => setIdentifier(event.target.value)}
          placeholder="username / email / 09xxxxxxxxx"
        />
      </Sheet>

      {/* Add box */}
      <Sheet
        open={addingBox}
        onOpenChange={setAddingBox}
        title="افزودن باکس"
        footer={
          <Button
            className="w-full"
            loading={addBox.isPending}
            disabled={!selectedFundAssetCode}
            onClick={() => addBox.mutate(selectedFundAssetCode)}
          >
            افزودن باکس
          </Button>
        }
      >
        <div className="space-y-3">
          <Field
            label="جست‌وجوی دارایی"
            value={assetSearch}
            onChange={(event) => setAssetSearch(event.target.value)}
            placeholder="نام یا کد دارایی"
          />
        <label className="block space-y-1.5 text-sm font-medium">
          دارایی
          <select
            value={selectedFundAssetCode}
            onChange={(event) => setAssetCode(event.target.value)}
            className="tap-target w-full rounded-[var(--radius-field)] border border-input bg-surface px-3 py-2.5 text-sm"
          >
            {availableFundAssets.map((item) => (
              <option key={item.assetCode} value={item.assetCode}>
                {item.labelFa} ({item.assetCode})
              </option>
            ))}
          </select>
        </label>
        </div>
      </Sheet>

      {/* Cancel confirmation */}
      <Sheet
        open={cancelling}
        onOpenChange={setCancelling}
        title="لغو صندوق"
        description="دارایی هر عضو دقیقاً به همان مقدار به باکس شخصی‌اش برمی‌گردد و موجودی صندوق صفر می‌شود. این کار قطعی است."
        footer={
          <div className="flex gap-2">
            <Button variant="ghost" className="flex-1" onClick={() => setCancelling(false)}>
              انصراف
            </Button>
            <Button
              variant="danger"
              className="flex-1"
              loading={cancelFund.isPending}
              onClick={() => cancelFund.mutate()}
            >
              لغو قطعی صندوق
            </Button>
          </div>
        }
      >
        <ul className="space-y-2 text-sm">
          {data.boxes.map((box) => (
            <li key={box.id} className="flex items-center justify-between gap-2">
              <span>{box.name}</span>
              <span className="num font-semibold">
                {formatQuantity(box.total, box.assetCode, { denomination, withUnit: true })}
              </span>
            </li>
          ))}
        </ul>
      </Sheet>

      {completing ? (
        <CompletionSheet
          fund={data}
          denomination={denomination}
          onClose={() => setCompleting(false)}
          onDone={refresh}
        />
      ) : null}
    </div>
  );
}

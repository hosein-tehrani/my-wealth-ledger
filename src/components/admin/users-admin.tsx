"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  Eye,
  KeyRound,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  UserRound,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { api, FundboxApiError } from "@/lib/api-client";
import { formatJalaliDateTime } from "@/lib/formatting/date";
import { formatCount, formatQuantity, type IrrDenomination } from "@/lib/formatting/number";
import { Button } from "@/components/ui/button";
import { Card, CardMeta, CardTitle, Skeleton } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface AdminUser {
  id: string;
  username: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  role: "USER" | "ADMIN";
  status: "ACTIVE" | "DISABLED";
  mustChangePassword: boolean;
  boxCount: number;
  fundCount: number;
  activeSessionCount: number;
  lastLoginAt: string | null;
  createdAt: string;
}

interface AdminPortfolio {
  user: { id: string; username: string; displayName: string };
  displayAssetCode: string;
  kpis: {
    totalDisplay: string | null;
    availableDisplay: string | null;
    investedDisplay: string | null;
  };
  valuationStatus: "FRESH" | "STALE" | "UNAVAILABLE";
  boxes: {
    id: string;
    name: string;
    assetCode: string;
    color: string;
    totalOwned: string;
    allocated: string;
    available: string;
    priceStatus: "FRESH" | "STALE" | "UNAVAILABLE";
  }[];
  fundShares: {
    fundId: string;
    fundName: string;
    fundColor: string;
    assetCode: string;
    amount: string;
  }[];
}

type EditorState = { mode: "create" } | { mode: "edit"; user: AdminUser };

export function UsersAdmin({
  currentUserId,
  denomination,
}: {
  currentUserId: string;
  denomination: IrrDenomination;
}) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [displayAssetCode, setDisplayAssetCode] = useState("IRR");
  const [roleFilter, setRoleFilter] = useState<"ALL" | "USER" | "ADMIN">("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "DISABLED">("ALL");

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const users = useQuery({
    queryKey: ["admin-users", debouncedSearch],
    queryFn: () =>
      api.get<AdminUser[]>(
        `/admin/users${debouncedSearch ? `?q=${encodeURIComponent(debouncedSearch)}` : ""}`,
      ),
  });

  const portfolio = useQuery({
    queryKey: ["admin-user-assets", selectedUser?.id, displayAssetCode],
    queryFn: () =>
      api.get<AdminPortfolio>(
        `/admin/users/${selectedUser!.id}/assets?currency=${displayAssetCode}`,
      ),
    enabled: Boolean(selectedUser),
  });

  const refreshUsers = () => queryClient.invalidateQueries({ queryKey: ["admin-users"] });
  const visibleUsers = (users.data ?? []).filter(
    (user) =>
      (roleFilter === "ALL" || user.role === roleFilter) &&
      (statusFilter === "ALL" || user.status === statusFilter),
  );

  return (
    <div className="space-y-5 pt-2">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">مدیریت کاربران</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            ایجاد حساب، مدیریت دسترسی و مشاهدهٔ وضعیت دارایی کاربران
          </p>
        </div>
        <Button size="sm" onClick={() => setEditor({ mode: "create" })}>
          <Plus className="size-4" aria-hidden />
          کاربر جدید
        </Button>
      </header>

      <Card className="space-y-3">
        <Field
          label="جست‌وجوی کاربران"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="نام، نام کاربری، ایمیل یا شماره موبایل"
          suffix={<Search className="size-4 text-muted-foreground" aria-hidden />}
        />
        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1 text-xs font-medium">
            نقش
            <select
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value as typeof roleFilter)}
              className="tap-target w-full rounded-[var(--radius-field)] border border-input bg-surface px-3 py-2 text-sm"
            >
              <option value="ALL">همه نقش‌ها</option>
              <option value="USER">کاربر</option>
              <option value="ADMIN">مدیر</option>
            </select>
          </label>
          <label className="space-y-1 text-xs font-medium">
            وضعیت
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}
              className="tap-target w-full rounded-[var(--radius-field)] border border-input bg-surface px-3 py-2 text-sm"
            >
              <option value="ALL">همه وضعیت‌ها</option>
              <option value="ACTIVE">فعال</option>
              <option value="DISABLED">غیرفعال</option>
            </select>
          </label>
        </div>
        {users.data ? (
          <CardMeta>{formatCount(visibleUsers.length)} کاربر نمایش داده می‌شود.</CardMeta>
        ) : null}
      </Card>

      {users.isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <Skeleton key={item} className="h-48 rounded-[var(--radius-card)]" />
          ))}
        </div>
      ) : users.isError ? (
        <Card className="space-y-3 text-center">
          <AlertCircle className="mx-auto size-7 text-danger" aria-hidden />
          <p className="text-sm font-semibold">فهرست کاربران دریافت نشد.</p>
          <Button size="sm" variant="soft" onClick={() => void users.refetch()}>
            <RefreshCw className="size-4" aria-hidden />
            تلاش دوباره
          </Button>
        </Card>
      ) : visibleUsers.length === 0 ? (
        <Card className="py-10 text-center">
          <Users className="mx-auto size-9 text-muted-foreground" aria-hidden />
          <p className="mt-3 text-sm font-semibold">کاربری با این مشخصات پیدا نشد.</p>
        </Card>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visibleUsers.map((user) => (
            <li key={user.id}>
              <UserCard
                user={user}
                isCurrentUser={user.id === currentUserId}
                onInspect={() => {
                  setDisplayAssetCode("IRR");
                  setSelectedUser(user);
                }}
                onEdit={() => setEditor({ mode: "edit", user })}
              />
            </li>
          ))}
        </ul>
      )}

      {editor ? (
        <UserEditor
          key={editor.mode === "create" ? "create" : editor.user.id}
          state={editor}
          isCurrentUser={editor.mode === "edit" && editor.user.id === currentUserId}
          onClose={() => setEditor(null)}
          onDone={(destination) => {
            setEditor(null);
            void refreshUsers();
            if (editor.mode === "edit" && selectedUser?.id === editor.user.id) {
              setSelectedUser(null);
            }
            if (destination) window.location.assign(destination);
          }}
        />
      ) : null}

      <Sheet
        open={Boolean(selectedUser)}
        onOpenChange={(open) => !open && setSelectedUser(null)}
        title={selectedUser ? `وضعیت ${displayName(selectedUser)}` : "وضعیت کاربر"}
        description={selectedUser ? `@${selectedUser.username}` : undefined}
        className="sm:w-[42rem]"
      >
        {selectedUser ? (
          <Tabs defaultValue="overview">
            <TabsList>
              <TabsTrigger value="overview">مشخصات</TabsTrigger>
              <TabsTrigger value="assets">دارایی‌ها</TabsTrigger>
              <TabsTrigger value="funds">صندوق‌ها</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-3">
              <dl className="grid gap-2 sm:grid-cols-2">
                <Info label="وضعیت" value={selectedUser.status === "ACTIVE" ? "فعال" : "غیرفعال"} />
                <Info label="نقش" value={selectedUser.role === "ADMIN" ? "مدیر" : "کاربر"} />
                <Info label="ایمیل" value={selectedUser.email || "ثبت نشده"} dir="ltr" />
                <Info label="شماره موبایل" value={selectedUser.phone || "ثبت نشده"} dir="ltr" />
                <Info label="تعداد باکس" value={formatCount(selectedUser.boxCount)} />
                <Info label="تعداد صندوق" value={formatCount(selectedUser.fundCount)} />
                <Info
                  label="نشست‌های فعال"
                  value={formatCount(selectedUser.activeSessionCount)}
                />
                <Info
                  label="آخرین ورود موفق"
                  value={
                    selectedUser.lastLoginAt
                      ? formatJalaliDateTime(selectedUser.lastLoginAt)
                      : "ورودی ثبت نشده"
                  }
                />
                <Info
                  label="تغییر اجباری رمز"
                  value={selectedUser.mustChangePassword ? "بله" : "خیر"}
                />
                <Info label="تاریخ ایجاد" value={formatJalaliDateTime(selectedUser.createdAt)} />
              </dl>
              <Button className="w-full" variant="soft" onClick={() => setEditor({ mode: "edit", user: selectedUser })}>
                <Pencil className="size-4" aria-hidden />
                ویرایش کاربر
              </Button>
            </TabsContent>

            <TabsContent value="assets" className="space-y-3">
              <label className="block space-y-1.5 text-sm font-medium">
                واحد نمایش ارزش
                <select
                  value={displayAssetCode}
                  onChange={(event) => setDisplayAssetCode(event.target.value)}
                  className="tap-target w-full rounded-[var(--radius-field)] border border-input bg-surface px-3 py-2.5 text-sm"
                >
                  <option value="IRR">{denomination === "TOMAN" ? "تومان" : "ریال"}</option>
                  <option value="USD">دلار آمریکا</option>
                  <option value="EUR">یورو</option>
                  <option value="GOLD_18K">طلای ۱۸ عیار</option>
                </select>
              </label>
              <PortfolioState
                query={portfolio}
                denomination={denomination}
                displayAssetCode={displayAssetCode}
              />
            </TabsContent>

            <TabsContent value="funds">
              {portfolio.isLoading ? (
                <Skeleton className="h-32 rounded-[var(--radius-card)]" />
              ) : portfolio.isError ? (
                <ErrorRetry onRetry={() => void portfolio.refetch()} />
              ) : portfolio.data?.fundShares.length === 0 ? (
                <Card className="text-center text-sm font-semibold">
                  این کاربر در هیچ صندوقی سهم فعال ندارد.
                </Card>
              ) : (
                <ul className="space-y-2">
                  {portfolio.data?.fundShares.map((share, index) => (
                    <li key={`${share.fundId}-${share.assetCode}-${index}`}>
                      <Card className="flex items-center justify-between gap-3 p-3.5">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">{share.fundName}</p>
                          <CardMeta>{share.assetCode}</CardMeta>
                        </div>
                        <span className="num shrink-0 text-sm font-bold">
                          {formatQuantity(share.amount, share.assetCode, {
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
        ) : null}
      </Sheet>
    </div>
  );
}

function UserCard({
  user,
  isCurrentUser,
  onInspect,
  onEdit,
}: {
  user: AdminUser;
  isCurrentUser: boolean;
  onInspect: () => void;
  onEdit: () => void;
}) {
  return (
    <Card className="h-full space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden
            className="grid size-10 shrink-0 place-items-center rounded-[var(--radius-field)] bg-primary/12 text-primary"
          >
            {user.role === "ADMIN" ? <ShieldCheck className="size-5" /> : <UserRound className="size-5" />}
          </span>
          <div className="min-w-0">
            <CardTitle className="truncate">{displayName(user)}</CardTitle>
            <CardMeta className="truncate" dir="ltr">@{user.username}</CardMeta>
          </div>
        </div>
        <span
          className={`shrink-0 rounded-[var(--radius-pill)] px-2.5 py-1 text-[0.65rem] font-bold ${
            user.status === "ACTIVE" ? "bg-success/15 text-success" : "bg-danger/15 text-danger"
          }`}
        >
          {user.status === "ACTIVE" ? "فعال" : "غیرفعال"}
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5 text-[0.65rem] font-semibold">
        <span className="rounded-[var(--radius-pill)] bg-muted px-2.5 py-1">
          {user.role === "ADMIN" ? "مدیر" : "کاربر"}
        </span>
        {isCurrentUser ? (
          <span className="rounded-[var(--radius-pill)] bg-accent/20 px-2.5 py-1 text-accent-foreground">
            حساب شما
          </span>
        ) : null}
        {user.mustChangePassword ? (
          <span className="rounded-[var(--radius-pill)] bg-warning/15 px-2.5 py-1">
            نیازمند تغییر رمز
          </span>
        ) : null}
      </div>

      <dl className="grid grid-cols-2 gap-2 text-xs">
        <Info label="باکس‌ها" value={formatCount(user.boxCount)} compact />
        <Info label="صندوق‌ها" value={formatCount(user.fundCount)} compact />
      </dl>

      <div className="grid grid-cols-2 gap-2">
        <Button size="sm" variant="outline" onClick={onInspect}>
          <Eye className="size-4" aria-hidden />
          بررسی وضعیت
        </Button>
        <Button size="sm" variant="soft" onClick={onEdit}>
          <Pencil className="size-4" aria-hidden />
          ویرایش
        </Button>
      </div>
    </Card>
  );
}

function UserEditor({
  state,
  isCurrentUser,
  onClose,
  onDone,
}: {
  state: EditorState;
  isCurrentUser: boolean;
  onClose: () => void;
  onDone: (destination?: "/login" | "/assets") => void;
}) {
  const editing = state.mode === "edit";
  const user = editing ? state.user : null;
  const [username, setUsername] = useState(user?.username ?? "");
  const [firstName, setFirstName] = useState(user?.firstName ?? "");
  const [lastName, setLastName] = useState(user?.lastName ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"USER" | "ADMIN">(user?.role ?? "USER");
  const [status, setStatus] = useState<"ACTIVE" | "DISABLED">(user?.status ?? "ACTIVE");
  const [mustChangePassword, setMustChangePassword] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: () => {
      if (editing) {
        return api.patch(`/admin/users/${user!.id}`, {
          username,
          firstName,
          lastName,
          email,
          phone,
          role,
          status,
          ...(password ? { password } : {}),
        });
      }
      return api.post("/admin/users", {
        username,
        password,
        firstName,
        lastName,
        email,
        phone,
        role,
        mustChangePassword,
      });
    },
    onSuccess: () => {
      toast.success(editing ? "اطلاعات کاربر به‌روزرسانی شد." : "کاربر جدید ساخته شد.");
      const destination =
        editing && isCurrentUser && (password || status === "DISABLED")
          ? "/login"
          : editing && isCurrentUser && role === "USER"
            ? "/assets"
            : undefined;
      onDone(destination);
    },
    onError: (caught) =>
      setError(
        caught instanceof FundboxApiError ? caught.info.message : "ذخیرهٔ اطلاعات انجام نشد.",
      ),
  });

  const passwordError =
    password.length > 0 && password.length < 8 ? "رمز عبور باید حداقل ۸ نویسه باشد." : null;
  const invalid =
    username.trim().length < 3 ||
    (!editing && password.length < 8) ||
    passwordError !== null;

  return (
    <Sheet
      open
      onOpenChange={(open) => !open && onClose()}
      title={editing ? `ویرایش ${displayName(user!)}` : "ایجاد کاربر جدید"}
      description={editing ? "فیلدهای لازم را تغییر بده؛ رمز خالی بدون تغییر می‌ماند." : "برای کاربر یک حساب امن بساز."}
      className="sm:w-[38rem]"
      footer={
        <div className="flex gap-2">
          <Button className="flex-1" variant="ghost" onClick={onClose}>انصراف</Button>
          <Button
            className="flex-1"
            loading={save.isPending}
            disabled={invalid}
            onClick={() => {
              setError(null);
              save.mutate();
            }}
          >
            ذخیره
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {error ? (
          <p role="alert" className="rounded-[var(--radius-field)] bg-danger/10 px-3 py-2 text-xs font-medium text-danger">
            {error}
          </p>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="نام" value={firstName} onChange={(event) => setFirstName(event.target.value)} />
          <Field label="نام خانوادگی" value={lastName} onChange={(event) => setLastName(event.target.value)} />
        </div>
        <Field
          label="نام کاربری"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          dir="ltr"
          autoComplete="off"
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="ایمیل (اختیاری)"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            dir="ltr"
          />
          <Field
            label="شماره موبایل (اختیاری)"
            type="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            dir="ltr"
          />
        </div>
        <Field
          label={editing ? "رمز عبور جدید (اختیاری)" : "رمز عبور اولیه"}
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={passwordError}
          hint={editing ? "با واردکردن رمز جدید، همهٔ نشست‌های کاربر بسته می‌شوند." : "حداقل ۸ نویسه"}
          autoComplete="new-password"
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5 text-sm font-medium">
            نقش
            <select
              value={role}
              onChange={(event) => setRole(event.target.value as "USER" | "ADMIN")}
              className="tap-target w-full rounded-[var(--radius-field)] border border-input bg-surface px-3 py-2.5 text-sm"
            >
              <option value="USER">کاربر</option>
              <option value="ADMIN">مدیر</option>
            </select>
          </label>
          {editing ? (
            <label className="block space-y-1.5 text-sm font-medium">
              وضعیت
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value as "ACTIVE" | "DISABLED")}
                className="tap-target w-full rounded-[var(--radius-field)] border border-input bg-surface px-3 py-2.5 text-sm"
              >
                <option value="ACTIVE">فعال</option>
                <option value="DISABLED">غیرفعال</option>
              </select>
            </label>
          ) : null}
        </div>
        {!editing ? (
          <label className="flex min-h-11 items-center gap-3 rounded-[var(--radius-field)] bg-muted px-3 py-2 text-sm">
            <input
              type="checkbox"
              checked={mustChangePassword}
              onChange={(event) => setMustChangePassword(event.target.checked)}
              className="size-4 accent-primary"
            />
            الزام تغییر رمز در اولین ورود
          </label>
        ) : null}
        {editing && (password || status === "DISABLED") ? (
          <p className="flex items-start gap-2 rounded-[var(--radius-field)] bg-warning/15 px-3 py-2 text-xs">
            <KeyRound className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
            {status === "DISABLED"
              ? "با غیرفعال‌کردن حساب، همهٔ نشست‌های فعال کاربر بسته می‌شوند."
              : "با بازنشانی رمز، همهٔ نشست‌های فعال کاربر بسته می‌شوند."}
          </p>
        ) : null}
        {editing && isCurrentUser ? (
          <p className="text-xs text-muted-foreground">
            این حساب فعلی شماست. سیستم اجازه نمی‌دهد آخرین مدیر فعال را غیرفعال یا تنزل نقش بدهید.
          </p>
        ) : null}
      </div>
    </Sheet>
  );
}

function PortfolioState({
  query,
  denomination,
  displayAssetCode,
}: {
  query: ReturnType<typeof useQuery<AdminPortfolio>>;
  denomination: IrrDenomination;
  displayAssetCode: string;
}) {
  if (query.isLoading) return <Skeleton className="h-56 rounded-[var(--radius-card)]" />;
  if (query.isError) return <ErrorRetry onRetry={() => void query.refetch()} />;
  if (!query.data) return null;

  return (
    <div className="space-y-3">
      {query.data.valuationStatus === "UNAVAILABLE" ? (
        <p className="rounded-[var(--radius-field)] bg-warning/15 px-3 py-2 text-xs">
          بخشی از قیمت‌ها در دسترس نیست و جمع ارزش دارایی قابل اتکا نیست.
        </p>
      ) : null}
      <dl className="grid grid-cols-3 gap-2 text-center text-xs">
        {[
          { label: "کل", value: query.data.kpis.totalDisplay },
          { label: "قابل استفاده", value: query.data.kpis.availableDisplay },
          { label: "در صندوق‌ها", value: query.data.kpis.investedDisplay },
        ].map((item) => (
          <div key={item.label} className="rounded-[var(--radius-field)] bg-muted px-2 py-2.5">
            <dt className="text-muted-foreground">{item.label}</dt>
            <dd className="num mt-1 font-bold">
              {item.value === null
                ? "ناموجود"
                : formatQuantity(item.value, displayAssetCode, { denomination })}
            </dd>
          </div>
        ))}
      </dl>
      {query.data.boxes.length === 0 ? (
        <Card className="text-center text-sm font-semibold">این کاربر باکسی ندارد.</Card>
      ) : (
        <ul className="space-y-2">
          {query.data.boxes.map((box) => (
            <li key={box.id}>
              <Card className="space-y-2 p-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="size-2.5 shrink-0 rounded-full" style={{ background: box.color }} />
                    <p className="truncate text-sm font-semibold">{box.name}</p>
                  </div>
                  <span className="num shrink-0 text-sm font-bold">
                    {formatQuantity(box.totalOwned, box.assetCode, { denomination, withUnit: true })}
                  </span>
                </div>
                <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
                  <span className="num">
                    قابل استفاده: {formatQuantity(box.available, box.assetCode, { denomination })}
                  </span>
                  <span className="num">
                    سرمایه‌گذاری‌شده: {formatQuantity(box.allocated, box.assetCode, { denomination })}
                  </span>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Info({
  label,
  value,
  compact,
  dir,
}: {
  label: string;
  value: string;
  compact?: boolean;
  dir?: "ltr" | "rtl";
}) {
  return (
    <div className={`rounded-[var(--radius-field)] bg-muted ${compact ? "px-2.5 py-2" : "px-3 py-2.5"}`}>
      <dt className="text-[0.65rem] text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 truncate text-xs font-semibold" dir={dir}>{value}</dd>
    </div>
  );
}

function ErrorRetry({ onRetry }: { onRetry: () => void }) {
  return (
    <Card className="space-y-3 text-center">
      <AlertCircle className="mx-auto size-6 text-danger" aria-hidden />
      <p className="text-xs font-semibold">اطلاعات کاربر دریافت نشد.</p>
      <Button size="sm" variant="soft" onClick={onRetry}>
        <RefreshCw className="size-4" aria-hidden />
        تلاش دوباره
      </Button>
    </Card>
  );
}

function displayName(user: Pick<AdminUser, "username" | "firstName" | "lastName">) {
  return [user.firstName, user.lastName].filter(Boolean).join(" ").trim() || user.username;
}

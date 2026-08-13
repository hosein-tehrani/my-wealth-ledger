"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, Skeleton } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { api, FundboxApiError } from "@/lib/api-client";
import { applyTheme, readTheme } from "@/components/theme";

interface Profile {
  username: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  irrDenomination: "RIAL" | "TOMAN";
  mustChangePassword: boolean;
}

/** Profile IS the settings page (spec §47). */
export function ProfileForm() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["profile"],
    queryFn: () => api.get<Profile>("/profile"),
  });

  const [form, setForm] = useState<Partial<Profile>>({});
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "" });
  const [theme, setTheme] = useState<"light" | "dark" | "system">("system");
  const [saving, setSaving] = useState(false);

  useEffect(() => setTheme(readTheme()), []);
  useEffect(() => {
    if (data) setForm(data);
  }, [data]);

  async function save() {
    setSaving(true);
    try {
      await api.patch("/profile", {
        firstName: form.firstName ?? "",
        lastName: form.lastName ?? "",
        email: form.email ?? "",
        phone: form.phone ?? "",
        irrDenomination: form.irrDenomination,
      });
      toast.success("پروفایل به‌روزرسانی شد.");
      await queryClient.invalidateQueries({ queryKey: ["profile"] });
    } catch (error) {
      toast.error(error instanceof FundboxApiError ? error.info.message : "ذخیره انجام نشد.");
    } finally {
      setSaving(false);
    }
  }

  async function changePassword() {
    try {
      await api.post("/profile/password", passwords);
      setPasswords({ currentPassword: "", newPassword: "" });
      toast.success("رمز عبور تغییر کرد.");
    } catch (error) {
      toast.error(error instanceof FundboxApiError ? error.info.message : "تغییر رمز انجام نشد.");
    }
  }

  if (isLoading || !data) return <Skeleton className="h-96 rounded-[var(--radius-card)]" />;

  return (
    <div className="space-y-4">
      {data.mustChangePassword ? (
        <p className="rounded-[var(--radius-field)] bg-warning/15 px-3 py-2 text-xs">
          این حساب با رمز عبور اولیه ساخته شده است. برای امنیت، همین حالا آن را تغییر بده.
        </p>
      ) : null}

      <Card>
        <CardTitle>اطلاعات شخصی</CardTitle>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field
            label="نام"
            value={form.firstName ?? ""}
            onChange={(e) => setForm({ ...form, firstName: e.target.value })}
          />
          <Field
            label="نام خانوادگی"
            value={form.lastName ?? ""}
            onChange={(e) => setForm({ ...form, lastName: e.target.value })}
          />
          <Field
            label="نام کاربری"
            value={form.username ?? ""}
            readOnly
            dir="ltr"
            hint="برای تغییر نام کاربری با مدیر تماس بگیر."
          />
          <Field
            label="ایمیل"
            value={form.email ?? ""}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            dir="ltr"
          />
          <Field
            label="موبایل"
            value={form.phone ?? ""}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            dir="ltr"
          />
          <label className="space-y-1.5 text-sm">
            <span className="block font-medium">واحد نمایش پول ایران</span>
            <select
              value={form.irrDenomination ?? "TOMAN"}
              onChange={(e) =>
                setForm({ ...form, irrDenomination: e.target.value as "RIAL" | "TOMAN" })
              }
              className="tap-target w-full rounded-[var(--radius-field)] border border-input bg-surface px-3 py-2.5"
            >
              <option value="TOMAN">تومان</option>
              <option value="RIAL">ریال</option>
            </select>
          </label>
        </div>
        <Button className="mt-4" loading={saving} onClick={save}>
          ذخیره تغییرات
        </Button>
      </Card>

      <Card>
        <CardTitle>تغییر رمز عبور</CardTitle>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field
            label="رمز عبور فعلی"
            type="password"
            value={passwords.currentPassword}
            onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
            dir="ltr"
          />
          <Field
            label="رمز عبور جدید"
            type="password"
            value={passwords.newPassword}
            onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
            dir="ltr"
          />
        </div>
        <Button className="mt-4" variant="soft" onClick={changePassword}>
          تغییر رمز عبور
        </Button>
      </Card>

      <Card>
        <CardTitle>پوسته</CardTitle>
        <div className="mt-3 flex gap-2">
          {(["light", "dark", "system"] as const).map((option) => (
            <Button
              key={option}
              variant={theme === option ? "primary" : "outline"}
              size="sm"
              onClick={() => {
                setTheme(option);
                applyTheme(option);
              }}
            >
              {option === "light" ? "روشن" : option === "dark" ? "تیره" : "سیستم"}
            </Button>
          ))}
        </div>
      </Card>
    </div>
  );
}

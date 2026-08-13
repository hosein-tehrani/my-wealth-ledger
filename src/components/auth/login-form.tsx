"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { VaultIllustration } from "@/components/illustrations";
import { api, FundboxApiError } from "@/lib/api-client";
import { useOnlineStatus } from "@/hooks/use-online-status";

/** Single universal identifier + password (spec §49). */
export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const online = useOnlineStatus();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = await api.post<{ mustChangePassword: boolean }>("/auth/login", {
        identifier,
        password,
      });
      if (result.mustChangePassword) {
        toast.warning("برای امنیت بیشتر، رمز عبور اولیه را تغییر بده.");
        router.replace("/profile");
      } else {
        router.replace(params.get("redirect") ?? "/assets");
      }
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof FundboxApiError
          ? caught.info.message
          : "ورود ناموفق بود. دوباره تلاش کن.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card glass className="w-full max-w-sm p-6 shadow-lifted">
      <div className="mb-5 text-center">
        <VaultIllustration className="mx-auto h-20 w-auto" />
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight">Fundbox</h1>
        <p className="mt-1 text-xs text-muted-foreground">
          دفتر دارایی شخصی تو — طلا، ارز و تومان.
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field
          label="نام کاربری / ایمیل / موبایل"
          value={identifier}
          onChange={(event) => setIdentifier(event.target.value)}
          autoComplete="username"
          dir="ltr"
          required
        />
        <Field
          label="رمز عبور"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          dir="ltr"
          error={error}
          required
        />
        <Button type="submit" size="block" loading={loading} disabled={!online}>
          ورود
        </Button>
        {!online ? (
          <p className="text-center text-xs text-warning">برای ورود باید آنلاین باشی.</p>
        ) : null}
      </form>
    </Card>
  );
}

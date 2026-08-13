import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";
import { Skeleton } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "ورود به Fundbox",
  description: "با نام کاربری، ایمیل یا شماره موبایل خود به Fundbox وارد شو.",
};

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <Suspense
        fallback={<Skeleton className="h-96 w-full max-w-sm rounded-[var(--radius-card)]" />}
      >
        <LoginForm />
      </Suspense>
    </main>
  );
}

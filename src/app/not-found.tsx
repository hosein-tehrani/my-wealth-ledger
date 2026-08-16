import Link from "next/link";
import { Compass, Home } from "lucide-react";
import { Card, CardMeta } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "صفحه پیدا نشد | Fundbox",
  description: "این نشانی در Fundbox وجود ندارد. به صفحه دارایی‌ها برگرد.",
};

/** Global 404. Styled exactly like the rest of the app shell (spec §88). */
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-6xl items-center justify-center px-4 py-10 sm:px-6">
      <Card glass className="w-full max-w-md space-y-4 text-center">
        <span
          aria-hidden
          className="mx-auto grid size-16 place-items-center rounded-full bg-primary/12 text-primary"
        >
          <Compass className="size-8" />
        </span>
        <div className="space-y-1.5">
          <p className="num text-4xl font-extrabold tracking-tight">۴۰۴</p>
          <h1 className="text-lg font-bold">این صفحه پیدا نشد</h1>
          <CardMeta>
            ممکن است نشانی را اشتباه وارد کرده باشی یا این بخش دیگر در دسترس نباشد.
          </CardMeta>
        </div>
        <Button asChild size="block" className="mt-2">
          <Link href="/assets">
            <Home className="size-4" aria-hidden />
            بازگشت به خانه
          </Link>
        </Button>
      </Card>
    </main>
  );
}

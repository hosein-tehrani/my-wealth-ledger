import { WifiOff } from "lucide-react";
import { Card } from "@/components/ui/card";

export default function OfflinePage() {
  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <Card glass className="max-w-sm text-center">
        <WifiOff className="mx-auto size-10 text-warning" aria-hidden />
        <h1 className="mt-3 text-lg font-bold">اتصال اینترنت قطع است</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Fundbox آفلاین فقط اطلاعات ذخیره‌شده را نشان می‌دهد. برای واریز، برداشت یا انتقال باید
          آنلاین باشی.
        </p>
      </Card>
    </main>
  );
}

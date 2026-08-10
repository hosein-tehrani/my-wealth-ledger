"use client";

import { WifiOff } from "lucide-react";
import { useOnlineStatus } from "@/hooks/use-online-status";

/** Persistent but elegant offline indicator (spec §80). */
export function OfflineBanner() {
  const online = useOnlineStatus();
  if (online) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 top-0 z-[60] flex items-center justify-center gap-2 border-b border-warning/40 bg-warning/15 px-4 py-2 text-xs font-medium text-foreground backdrop-blur"
    >
      <WifiOff className="size-4 text-warning" aria-hidden />
      <span>آفلاین هستی — فقط اطلاعات ذخیره‌شده را می‌بینی و تغییر مالی ممکن نیست.</span>
    </div>
  );
}

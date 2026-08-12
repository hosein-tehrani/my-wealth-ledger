import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUserOrNull } from "@/server/auth/guards";
import { HistoryView } from "@/components/assets/history-view";

export const metadata: Metadata = {
  title: "تاریخچه | Fundbox",
  description: "تاریخچه مالی و فعالیت‌های حساب: واریز، برداشت، انتقال به صندوق و رویدادهای صندوق‌ها.",
};

export default async function HistoryPage() {
  const user = await requireUserOrNull();
  if (!user) redirect("/login");
  return <HistoryView denomination={user.irrDenomination} />;
}

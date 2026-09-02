import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUserOrNull } from "@/server/auth/guards";
import { FundDetailView } from "@/components/funds/fund-detail";

export const metadata: Metadata = {
  title: "جزئیات صندوق | Fundbox",
  description: "سهم هر عضو، باکس‌های صندوق، تاریخچه تراکنش‌ها و مدیریت لغو یا اتمام صندوق.",
};

export default async function FundDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUserOrNull();
  if (!user) redirect("/login");
  const { id } = await params;
  return <FundDetailView fundId={id} denomination={user.irrDenomination} />;
}

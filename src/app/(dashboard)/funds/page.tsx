import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUserOrNull } from "@/server/auth/guards";
import { FundsOverview } from "@/components/funds/funds-overview";

export const metadata: Metadata = {
  title: "صندوق‌ها | Fundbox",
  description: "صندوق‌های مشترک، سهم شفاف هر عضو و مدیریت لغو یا اتمام صندوق.",
};

export default async function FundsPage() {
  const user = await requireUserOrNull();
  if (!user) redirect("/login");
  return <FundsOverview denomination={user.irrDenomination} />;
}

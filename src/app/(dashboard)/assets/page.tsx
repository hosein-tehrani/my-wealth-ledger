import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUserOrNull } from "@/server/auth/guards";
import { AssetsDashboard } from "@/components/assets/assets-dashboard";

export const metadata: Metadata = {
  title: "دارایی‌های من | Fundbox",
  description: "کل دارایی، موجودی قابل استفاده و سهم سرمایه‌گذاری‌شده در صندوق‌ها را ببین.",
};

export default async function AssetsPage() {
  const user = await requireUserOrNull();
  if (!user) redirect("/login");

  return (
    <AssetsDashboard
      firstName={user.firstName ?? user.username}
      denomination={user.irrDenomination}
    />
  );
}

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { UsersAdmin } from "@/components/admin/users-admin";
import { requireUserOrNull } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: "مدیریت کاربران | Fundbox",
  description: "ایجاد، ویرایش و بررسی وضعیت کاربران Fundbox.",
};

export default async function AdminUsersPage() {
  const user = await requireUserOrNull();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/assets");

  return <UsersAdmin currentUserId={user.id} denomination={user.irrDenomination} />;
}

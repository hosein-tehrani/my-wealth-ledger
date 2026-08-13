import { redirect } from "next/navigation";
import { requireUserOrNull } from "@/server/auth/guards";
import { AppNav } from "@/components/navigation/app-nav";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUserOrNull();
  if (!user) redirect("/login");

  return (
    <div className="min-h-dvh">
      <AppNav
        role={user.role}
        displayName={user.firstName ?? user.username}
        avatarUrl={user.avatarUrl}
      />
      <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-4 sm:px-6 lg:pb-10">{children}</main>
    </div>
  );
}

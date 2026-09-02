"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Boxes, LogOut, Shield, User, Wallet } from "lucide-react";
import { api } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

/** Bottom tab bar on mobile, header nav on desktop (spec §54, §81). */
const BASE_ITEMS = [
  { href: "/assets", label: "دارایی‌های من", icon: Wallet },
  { href: "/funds", label: "صندوق‌ها", icon: Boxes },
  { href: "/profile", label: "پروفایل", icon: User },
];

const ADMIN_ITEM = { href: "/admin/users", label: "کاربران", icon: Shield };

export function AppNav({
  role,
  displayName,
  avatarUrl,
}: {
  role: "USER" | "ADMIN";
  displayName: string;
  avatarUrl: string | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const items = role === "ADMIN" ? [...BASE_ITEMS, ADMIN_ITEM] : BASE_ITEMS;

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  async function signOut() {
    await api.post("/auth/logout");
    router.replace("/login");
    router.refresh();
  }

  return (
    <>
      {/* Desktop header */}
      <header className="sticky top-0 z-40 hidden border-b border-border/70 glass lg:block">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-6 px-6 py-3">
          <Link href="/assets" className="text-lg font-extrabold tracking-tight">
            Fundbox
          </Link>
          <nav aria-label="ناوبری اصلی" className="flex items-center gap-1">
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                className={cn(
                  "rounded-[var(--radius-pill)] px-3.5 py-2 text-sm font-medium transition-colors",
                  isActive(item.href)
                    ? "bg-primary/12 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="ms-auto flex items-center gap-3">
            <span className="text-sm text-muted-foreground">{displayName}</span>
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatarUrl} alt="" className="size-8 rounded-full object-cover" />
            ) : (
              <span
                aria-hidden
                className="grid size-8 place-items-center rounded-full bg-primary/15 text-xs font-bold text-primary"
              >
                {displayName.slice(0, 1)}
              </span>
            )}
            <Button variant="ghost" size="sm" onClick={signOut}>
              <LogOut className="size-4" aria-hidden />
              خروج
            </Button>
          </div>
        </div>
      </header>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="ناوبری اصلی"
        className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-border/70 glass lg:hidden"
      >
        <ul
          className={cn(
            "mx-auto grid max-w-md px-2 pt-1.5",
            role === "ADMIN" ? "grid-cols-5" : "grid-cols-4",
          )}
        >
          {items.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "tap-target flex flex-col items-center gap-1 rounded-[var(--radius-field)] px-1 py-1.5 text-[0.65rem] font-medium transition-colors",
                    active ? "text-primary" : "text-muted-foreground",
                  )}
                >
                  <Icon className={cn("size-5", active && "drop-shadow-sm")} aria-hidden />
                  {item.label}
                </Link>
              </li>
            );
          })}
          <li>
            <button
              onClick={signOut}
              className="tap-target flex w-full flex-col items-center gap-1 px-1 py-1.5 text-[0.65rem] font-medium text-muted-foreground"
            >
              <LogOut className="size-5" aria-hidden />
              خروج
            </button>
          </li>
        </ul>
      </nav>
    </>
  );
}

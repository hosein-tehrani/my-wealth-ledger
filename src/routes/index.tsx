import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Fundbox — دفتر دارایی و صندوق شخصی" },
      {
        name: "description",
        content:
          "Fundbox: a self-hostable personal asset and fund ledger built with Next.js, Prisma and SQLite. Source lives in /fundbox.",
      },
      { property: "og:title", content: "Fundbox — دفتر دارایی و صندوق شخصی" },
      {
        property: "og:description",
        content: "Self-hostable personal asset and fund ledger. Next.js + Prisma + SQLite.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Overview,
});

const invariants = [
  ["available = totalOwned − allocated", "سرمایه‌گذاری، مالکیت را کم نمی‌کند."],
  ["No overdraft", "برداشت و انتقال هرگز از موجودی قابل استفاده بیشتر نمی‌شود."],
  ["Member-scoped shares", "هر عضو فقط سهم خودش را برمی‌دارد."],
  ["Atomic operations", "هر عملیات مالی چندمرحله‌ای یک تراکنش دیتابیس است."],
  ["Immutable history", "تاریخچه مالی هرگز ویرایش یا حذف نمی‌شود."],
  ["Decimal only", "طلا ۴ رقم، ارز ۲ رقم، ریال/تومان بدون اعشار."],
];

const phases = [
  ["فاز ۱ — پایه", "Next.js، Prisma، SQLite، دیزاین‌سیستم، PWA"],
  ["فاز ۲ — احراز هویت", "Argon2id، نشست HttpOnly سه‌روزه، بوت‌استرپ ادمین"],
  ["فاز ۳ — دارایی شخصی", "جعبه تومان، واریز، برداشت، تاریخچه، ترتیب"],
  ["فاز ۴ — قیمت‌گذاری", "PriceProvider، آداپتر Servix، کش و داده کهنه"],
  ["فاز ۵ — داشبورد", "KPI، انتخاب ارز نمایش، نمودار دونات"],
];

function Overview() {
  return (
    <div dir="rtl" className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-3xl px-5 py-14">
        <p className="text-xs font-semibold tracking-widest text-muted-foreground">
          SELF-HOSTABLE CODEBASE
        </p>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight">Fundbox</h1>
        <p className="mt-3 leading-7 text-muted-foreground">
          دفتر دارایی شخصی برای طلا، ارز و تومان همراه با صندوق‌های مشترک. کد کامل
          Next.js + TypeScript + Prisma + SQLite در پوشه{" "}
          <code className="rounded bg-muted px-1.5 py-0.5 text-foreground">fundbox/</code> قرار
          دارد و روی سرور خودت اجرا می‌شود.
        </p>

        <pre className="mt-6 overflow-x-auto rounded-xl border border-border bg-muted p-4 text-left text-xs leading-6">
          <code>{`cd fundbox
cp .env.example .env   # SESSION_SECRET + SERVIX_API_KEY
npm install
npm run setup          # migrate + seed
npm run dev`}</code>
        </pre>

        <h2 className="mt-10 text-lg font-bold">قواعد تغییرناپذیر مالی</h2>
        <ul className="mt-3 space-y-2.5">
          {invariants.map(([rule, note]) => (
            <li key={rule} className="rounded-xl border border-border bg-card p-3.5">
              <p dir="ltr" className="text-left text-sm font-semibold">
                {rule}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{note}</p>
            </li>
          ))}
        </ul>

        <h2 className="mt-10 text-lg font-bold">آنچه ساخته شده</h2>
        <ul className="mt-3 space-y-2">
          {phases.map(([phase, detail]) => (
            <li key={phase} className="flex flex-wrap gap-x-2 text-sm">
              <span className="font-semibold">{phase}:</span>
              <span className="text-muted-foreground">{detail}</span>
            </li>
          ))}
        </ul>

        <p className="mt-8 text-xs leading-6 text-muted-foreground">
          فازهای ۶ تا ۹ (صندوق‌ها، عملیات مالی صندوق، دعوت‌ها و پنل ادمین) اسکیمای کامل،
          مخزن‌ها و قواعد مالی‌شان آماده است و رابط کاربری‌شان مرحله بعدی است. پیش از هر
          تغییری{" "}
          <code className="rounded bg-muted px-1.5 py-0.5 text-foreground">fundbox/agent.md</code>{" "}
          را بخوان.
        </p>
      </div>
    </div>
  );
}

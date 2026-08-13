import type { Metadata, Viewport } from "next";
import { Vazirmatn } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/components/app-providers";

const vazirmatn = Vazirmatn({
  subsets: ["arabic", "latin"],
  display: "swap",
  variable: "--font-vazirmatn",
});

export const metadata: Metadata = {
  title: "Fundbox | دارایی‌ها و صندوق‌های شخصی",
  description:
    "Fundbox یک دفتر دارایی شخصی است: طلا، ارز و تومان را ثبت کن، سهم خود در صندوق‌ها را ببین و ارزش دارایی‌هایت را دنبال کن.",
  applicationName: "Fundbox",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Fundbox" },
  icons: {
    icon: [{ url: "/icons/icon-192.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icons/icon-192.svg" }],
  },
  openGraph: {
    type: "website",
    title: "Fundbox | دارایی‌ها و صندوق‌های شخصی",
    description: "دفتر دارایی شخصی برای طلا، ارز و تومان با صندوق‌های مشترک.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf8f2" },
    { media: "(prefers-color-scheme: dark)", color: "#1b1b25" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <body className={`${vazirmatn.variable} min-h-dvh antialiased`}>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}

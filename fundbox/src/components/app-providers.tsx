"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { Toaster } from "sonner";
import { ThemeScript, ThemeWatcher } from "./theme";
import { ServiceWorkerRegistrar } from "./pwa/service-worker-registrar";
import { OfflineBanner } from "./pwa/offline-banner";

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Avoid duplicate requests while keeping data reasonably fresh.
            staleTime: 30_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeScript />
      <ThemeWatcher />
      <ServiceWorkerRegistrar />
      <OfflineBanner />
      {children}
      <Toaster
        position="top-center"
        dir="rtl"
        toastOptions={{
          style: {
            background: "var(--color-card)",
            color: "var(--color-card-foreground)",
            border: "1px solid var(--color-border)",
            borderRadius: "var(--radius-field)",
            fontFamily: "var(--font-sans)",
          },
        }}
      />
    </QueryClientProvider>
  );
}

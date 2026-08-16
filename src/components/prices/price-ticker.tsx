"use client";

import { useQuery } from "@tanstack/react-query";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { formatAgeFa, formatQuantity, type IrrDenomination } from "@/lib/formatting/number";

/**
 * Narrow price strip under the header. It reads ONLY our own cached prices
 * (the browser never talks to a price provider — spec §60) and refreshes on the
 * same TTL the backend uses, so no extra provider calls are triggered.
 */

interface PricesPayload {
  ttlSeconds: number;
  prices: {
    assetCode: string;
    valueRial: string | null;
    status: "FRESH" | "STALE" | "UNAVAILABLE";
    fetchedAt: string | null;
  }[];
}

const TICKER_CODES = ["GOLD_18K", "USD", "EUR"];

const LABELS: Record<string, string> = {
  GOLD_18K: "طلای ۱۸ عیار (گرم)",
  USD: "دلار",
  EUR: "یورو",
};

const DISMISS_KEY = "fundbox.ticker.dismissed";

export function PriceTicker({ denomination }: { denomination: IrrDenomination }) {
  const [hidden, setHidden] = useState(true);

  // Read the dismissal flag after hydration to avoid a mismatch.
  useEffect(() => {
    setHidden(window.localStorage.getItem(DISMISS_KEY) === "1");
  }, []);

  const { data } = useQuery({
    queryKey: ["prices", "ticker"],
    queryFn: () => api.get<PricesPayload>(`/prices?codes=${TICKER_CODES.join(",")}`),
    // Backend cache is 2 hours; re-asking more often would just hit the cache.
    staleTime: 30 * 60 * 1000,
    refetchInterval: 30 * 60 * 1000,
    enabled: !hidden,
  });

  if (hidden) return null;

  const rows = TICKER_CODES.map((code) => ({
    code,
    quote: data?.prices.find((price) => price.assetCode === code),
  }));

  const oldest = data?.prices
    .map((price) => price.fetchedAt)
    .filter((value): value is string => Boolean(value))
    .sort()[0];

  function dismiss() {
    window.localStorage.setItem(DISMISS_KEY, "1");
    setHidden(true);
  }

  return (
    <div className="border-b border-border/70 bg-surface-2/70">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-3 overflow-x-auto px-4 py-1.5 sm:px-6">
        <span className="shrink-0 text-[0.65rem] font-bold text-muted-foreground">
          قیمت لحظه‌ای
        </span>
        <ul className="flex flex-1 items-center gap-4">
          {rows.map(({ code, quote }) => (
            <li key={code} className="flex shrink-0 items-center gap-1.5 text-xs">
              <span className="text-muted-foreground">{LABELS[code] ?? code}</span>
              <span className="num font-bold">
                {quote?.valueRial
                  ? formatQuantity(quote.valueRial, "IRR", { denomination, withUnit: true })
                  : "—"}
              </span>
              {quote?.status === "STALE" ? (
                <span className="text-[0.6rem] text-warning">(قیمت ذخیره‌شده)</span>
              ) : null}
            </li>
          ))}
        </ul>
        {oldest ? (
          <span className="hidden shrink-0 text-[0.65rem] text-muted-foreground sm:block">
            به‌روزرسانی: {formatAgeFa(oldest)}
          </span>
        ) : null}
        <button
          type="button"
          onClick={dismiss}
          aria-label="بستن نوار قیمت"
          className="shrink-0 rounded-[var(--radius-field)] p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <X className="size-3.5" aria-hidden />
        </button>
      </div>
    </div>
  );
}

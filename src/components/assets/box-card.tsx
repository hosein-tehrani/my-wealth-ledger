"use client";

import { ArrowDownLeft, ArrowUpRight, Send } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatQuantity } from "@/lib/formatting/number";
import type { IrrDenomination } from "@/lib/formatting/number";

export interface BoxCardData {
  id: string;
  name: string;
  assetCode: string;
  color: string;
  totalOwned: string;
  allocated: string;
  available: string;
  valueRial: string;
  priceStatus: "FRESH" | "STALE" | "UNAVAILABLE";
}

/**
 * Personal box card (spec §10). The invested portion uses the box color at
 * reduced opacity; nothing here computes balances — the server sends them.
 */
export function BoxCard({
  box,
  denomination,
  disabled,
  onDeposit,
  onWithdraw,
  onTransfer,
}: {
  box: BoxCardData;
  denomination: IrrDenomination;
  disabled?: boolean;
  onDeposit: () => void;
  onWithdraw: () => void;
  onTransfer: () => void;
}) {
  const total = Number(box.totalOwned);
  const investedRatio = total > 0 ? (Number(box.allocated) / total) * 100 : 0;

  return (
    <Card className="animate-rise">
      <span
        aria-hidden
        className="absolute inset-x-0 top-0 h-1.5"
        style={{ backgroundColor: box.color }}
      />
      <div className="flex items-center gap-2.5">
        <span
          aria-hidden
          className="grid size-9 place-items-center rounded-[var(--radius-field)] text-xs font-bold"
          style={{ backgroundColor: `${box.color}26`, color: box.color }}
        >
          {box.assetCode === "IRR" ? "﷼" : box.assetCode.slice(0, 3)}
        </span>
        <h3 className="text-base font-bold tracking-tight">{box.name}</h3>
      </div>

      <p className="mt-3 num text-2xl font-extrabold tracking-tight">
        {formatQuantity(box.totalOwned, box.assetCode, { denomination, withUnit: true })}
      </p>

      <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-[var(--radius-field)] bg-muted px-3 py-2">
          <dt className="text-muted-foreground">قابل استفاده</dt>
          <dd className="num mt-0.5 font-bold">
            {formatQuantity(box.available, box.assetCode, { denomination })}
          </dd>
        </div>
        <div
          className="rounded-[var(--radius-field)] px-3 py-2"
          style={{ backgroundColor: `${box.color}1f` }}
        >
          <dt className="text-muted-foreground">سرمایه‌گذاری‌شده</dt>
          <dd className="num mt-0.5 font-bold">
            {formatQuantity(box.allocated, box.assetCode, { denomination })}
          </dd>
        </div>
      </dl>

      <div
        className="mt-3 h-2 overflow-hidden rounded-full bg-muted"
        role="img"
        aria-label={`سهم سرمایه‌گذاری‌شده: ${Math.round(investedRatio)} درصد`}
      >
        <div
          className="h-full rounded-full transition-[width] duration-500"
          style={{ width: `${Math.min(100, investedRatio)}%`, backgroundColor: `${box.color}80` }}
        />
      </div>

      {box.assetCode !== "IRR" ? (
        <p className="mt-3 text-xs text-muted-foreground">
          ارزش فعلی:{" "}
          {box.priceStatus === "UNAVAILABLE" ? (
            <span className="font-medium text-warning">قیمت در دسترس نیست</span>
          ) : (
            <span className="num font-semibold text-foreground">
              ≈ {formatQuantity(box.valueRial, "IRR", { denomination, withUnit: true })}
            </span>
          )}
        </p>
      ) : null}

      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button size="sm" variant="accent" onClick={onDeposit} disabled={disabled}>
          <ArrowDownLeft className="size-4" aria-hidden />
          واریز
        </Button>
        <Button size="sm" variant="soft" onClick={onWithdraw} disabled={disabled}>
          <ArrowUpRight className="size-4" aria-hidden />
          برداشت
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="col-span-2"
          onClick={onTransfer}
          disabled={disabled}
        >
          <Send className="size-4" aria-hidden />
          انتقال به صندوق
        </Button>
      </div>
    </Card>
  );
}

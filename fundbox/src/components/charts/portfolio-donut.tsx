"use client";

import { useMemo } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatPercent } from "@/lib/formatting/number";

export interface DonutSegment {
  assetCode: string;
  name: string;
  color: string;
  percent: number;
  valueRial: string;
}

/**
 * Portfolio donut. Percentages arrive pre-computed from Rial values, so the
 * selected display currency never changes the shape (spec §17).
 */
export function PortfolioDonut({ segments }: { segments: DonutSegment[] }) {
  const data = useMemo(
    () => segments.map((segment) => ({ ...segment, value: Number(segment.valueRial) })),
    [segments],
  );

  if (data.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        وقتی دارایی ثبت کنی، نمودار ترکیب دارایی‌ها اینجا ساخته می‌شود.
      </p>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
      <div className="h-44 w-44 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="62%"
              outerRadius="100%"
              paddingAngle={2}
              stroke="none"
            >
              {data.map((segment) => (
                <Cell key={segment.assetCode} fill={segment.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(_value, _name, entry) =>
                `${formatPercent((entry?.payload as DonutSegment)?.percent ?? 0)}٪`
              }
              contentStyle={{
                background: "var(--color-card)",
                border: "1px solid var(--color-border)",
                borderRadius: "var(--radius-field)",
                fontFamily: "var(--font-sans)",
                direction: "rtl",
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Accessible textual equivalent of the chart (spec §94). */}
      <ul className="w-full flex-1 space-y-2">
        {segments.map((segment) => (
          <li key={segment.assetCode} className="flex items-center gap-2.5 text-sm">
            <span
              aria-hidden
              className="size-3 shrink-0 rounded-full"
              style={{ backgroundColor: segment.color }}
            />
            <span className="flex-1 truncate">{segment.name}</span>
            <span className="num font-semibold text-muted-foreground">
              {formatPercent(segment.percent)}٪
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

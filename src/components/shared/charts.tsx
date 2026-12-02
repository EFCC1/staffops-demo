"use client";

import { Bar, BarChart, CartesianGrid, ReferenceLine, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { formatNumber } from "@/lib/format";

/** A single-series bar chart for side panels. Always sits in a fixed-height box. */
export function MiniBarChart({
  data,
  xKey,
  yKey,
  label,
  reference,
  referenceLabel,
  height = "h-[180px]",
}: {
  data: Record<string, string | number>[];
  xKey: string;
  yKey: string;
  label: string;
  reference?: number;
  referenceLabel?: string;
  height?: string;
}) {
  const config = { [yKey]: { label, color: "var(--chart-1)" } } satisfies ChartConfig;
  return (
    <ChartContainer config={config} className={`${height} aspect-auto w-full`}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} accessibilityLayer>
        <CartesianGrid vertical={false} />
        <XAxis dataKey={xKey} tickLine={false} axisLine={false} tickMargin={8} interval="preserveStartEnd" />
        <YAxis tickLine={false} axisLine={false} width={40} tickFormatter={(v: number) => formatNumber(v)} />
        <ChartTooltip cursor={false} content={<ChartTooltipContent formatter={(value) => <ValueRow label={label} value={`${formatNumber(Number(value))} h`} />} />} />
        {reference !== undefined && (
          <ReferenceLine
            y={reference}
            stroke="var(--muted-foreground)"
            strokeDasharray="4 4"
            label={{ value: referenceLabel, position: "insideTopRight", fill: "var(--muted-foreground)", fontSize: 11 }}
          />
        )}
        <Bar dataKey={yKey} fill={`var(--color-${yKey})`} radius={[4, 4, 0, 0]} maxBarSize={36} />
      </BarChart>
    </ChartContainer>
  );
}

/** One line in a chart tooltip: label on the left, value on the right. */
export function ValueRow({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="flex w-full min-w-36 items-center justify-between gap-4">
      <span className="flex items-center gap-1.5 text-muted-foreground">
        {color && <span aria-hidden className="size-2.5 rounded-[2px]" style={{ background: color }} />}
        {label}
      </span>
      <span className="font-medium text-foreground tabular-nums">{value}</span>
    </div>
  );
}

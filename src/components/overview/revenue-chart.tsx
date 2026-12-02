"use client";

import { Bar, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Panel, PanelHeader } from "@/components/shared/panel";
import { ChartKey } from "@/components/shared/chart-key";
import { ValueRow } from "@/components/shared/charts";
import { useStore } from "@/lib/store";
import { monthlyFinance } from "@/lib/metrics";
import { formatCurrencyWhole, formatPercent } from "@/lib/format";

const config = {
  revenue: { label: "Revenue", color: "var(--chart-1)" },
  staffCost: { label: "Staff cost", color: "var(--chart-4)" },
  margin: { label: "Margin", color: "var(--chart-5)" },
} satisfies ChartConfig;

const shortGbp = (v: number) => (Math.abs(v) >= 1000 ? `£${Math.round(v / 1000)}k` : `£${v}`);

export function RevenueChart() {
  const { state } = useStore();
  const data = monthlyFinance(state);

  return (
    <Panel>
      <PanelHeader title="Revenue and staff cost" description="Last 3 billing months, from invoices and approved timesheets." />
      <div className="grid grid-cols-1 gap-5 px-3 pb-5 sm:px-5 lg:grid-cols-[minmax(0,1fr)_220px]">
        <div className="space-y-3">
          <ChartContainer config={config} className="aspect-auto h-[260px] w-full">
            <ComposedChart data={data} margin={{ top: 8, right: 4, left: -4, bottom: 0 }} accessibilityLayer>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis tickLine={false} axisLine={false} width={48} tickFormatter={shortGbp} />
              <ChartTooltip
                cursor={{ fill: "var(--muted)" }}
                content={
                  <ChartTooltipContent
                    labelFormatter={(_, payload) => (payload?.[0]?.payload as (typeof data)[number] | undefined)?.label ?? ""}
                    formatter={(value, name) => {
                      const key = name as keyof typeof config;
                      return <ValueRow label={config[key]?.label ?? String(name)} value={formatCurrencyWhole(Number(value))} color={config[key]?.color} />;
                    }}
                  />
                }
              />
              <Bar dataKey="revenue" fill="var(--color-revenue)" radius={[4, 4, 0, 0]} maxBarSize={44} />
              <Bar dataKey="staffCost" fill="var(--color-staffCost)" radius={[4, 4, 0, 0]} maxBarSize={44} />
              <Line dataKey="margin" type="monotone" stroke="var(--color-margin)" strokeWidth={2} dot={{ r: 4, fill: "var(--color-margin)" }} />
            </ComposedChart>
          </ChartContainer>
          <div className="px-2">
            <ChartKey
              items={[
                { label: "Revenue", color: config.revenue.color },
                { label: "Staff cost", color: config.staffCost.color },
                { label: "Margin", color: config.margin.color, line: true },
              ]}
            />
          </div>
        </div>
        <dl className="grid grid-cols-3 gap-3 self-start lg:grid-cols-1">
          {data.map((m) => (
            <div key={m.month} className="rounded-lg bg-muted/60 px-3 py-2.5">
              <dt className="text-xs text-muted-foreground">{m.label} margin</dt>
              <dd className="mt-0.5 font-semibold tabular-nums">{formatCurrencyWhole(m.margin)}</dd>
              <dd className="text-xs text-muted-foreground tabular-nums">{formatPercent(m.marginRatio)} of revenue</dd>
            </div>
          ))}
        </dl>
      </div>
    </Panel>
  );
}

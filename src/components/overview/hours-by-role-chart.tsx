"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Panel, PanelHeader } from "@/components/shared/panel";
import { ChartKey } from "@/components/shared/chart-key";
import { ValueRow } from "@/components/shared/charts";
import { useStore } from "@/lib/store";
import { hoursByRoleByWeek } from "@/lib/metrics";
import { CURRENT_WEEK } from "@/lib/constants";
import { formatDayMonth, formatNumber } from "@/lib/format";

const config = {
  developer: { label: "Developers", color: "var(--chart-1)" },
  accountant: { label: "Accountants", color: "var(--chart-2)" },
  bookkeeper: { label: "Bookkeepers", color: "var(--chart-3)" },
  assistant: { label: "Virtual assistants", color: "var(--chart-4)" },
} satisfies ChartConfig;

const KEYS = Object.keys(config) as (keyof typeof config)[];

export function HoursByRoleChart() {
  const { state } = useStore();
  const data = hoursByRoleByWeek(state).map((row) => ({
    ...row,
    label: row.week === CURRENT_WEEK ? `${formatDayMonth(row.week)}*` : formatDayMonth(row.week),
  }));

  return (
    <Panel>
      <PanelHeader title="Hours logged by role" description="Last 6 weeks, by week commencing. *This week is to date." />
      <div className="space-y-3 px-3 pb-5 sm:px-5">
        <ChartContainer config={config} className="aspect-auto h-[280px] w-full">
          <BarChart data={data} margin={{ top: 4, right: 4, left: -8, bottom: 0 }} accessibilityLayer>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={12} />
            <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={(v: number) => formatNumber(v)} />
            <ChartTooltip
              cursor={{ fill: "var(--muted)" }}
              content={
                <ChartTooltipContent
                  labelFormatter={(_, payload) => {
                    const row = payload?.[0]?.payload as (typeof data)[number] | undefined;
                    return row ? `w/c ${formatDayMonth(row.week)}, ${formatNumber(row.total)} h total` : "";
                  }}
                  formatter={(value, name) => {
                    const key = name as keyof typeof config;
                    return <ValueRow label={config[key]?.label ?? String(name)} value={`${formatNumber(Number(value))} h`} color={config[key]?.color} />;
                  }}
                />
              }
            />
            {KEYS.map((key, i) => (
              <Bar key={key} dataKey={key} stackId="hours" fill={`var(--color-${key})`} radius={i === KEYS.length - 1 ? [4, 4, 0, 0] : 0} maxBarSize={56} />
            ))}
          </BarChart>
        </ChartContainer>
        <div className="px-2">
          <ChartKey items={KEYS.map((k) => ({ label: config[k].label, color: config[k].color }))} />
        </div>
      </div>
    </Panel>
  );
}

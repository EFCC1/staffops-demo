"use client";

import { useMemo, useState } from "react";
import { CalendarClock, Hand, Loader2, Play, Webhook } from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Panel, PanelHeader } from "@/components/shared/panel";
import { StatusBadge, ToolBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { ChartKey } from "@/components/shared/chart-key";
import { ValueRow } from "@/components/shared/charts";
import { FilterSelect } from "@/components/shared/table-bits";
import { useStore } from "@/lib/store";
import { automationImpact, automationStats, latestRun, runsPerDay } from "@/lib/metrics";
import { formatDayMonth, formatDuration, formatNumber, formatPercent, formatTime, plural } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Automation, AutomationTrigger } from "@/types";

const TRIGGER_ICONS: Record<AutomationTrigger, typeof CalendarClock> = { Schedule: CalendarClock, Webhook, Manual: Hand };

export function AutomationsView() {
  const { state } = useStore();
  const week = automationImpact(state);
  const totalSaved = state.automations.reduce((s, a) => s + automationStats(state, a.id).hoursSaved, 0);
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold tracking-tight">{plural(state.automations.length, "workflow")}</h2>
        <p className="text-sm text-muted-foreground">
          {formatNumber(week.runs)} runs this week, {formatPercent(week.successRate)} successful. About {formatNumber(Math.round(totalSaved))} hours of admin saved in the last 6 weeks.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        {state.automations.map((a) => (
          <AutomationCard key={a.id} automation={a} />
        ))}
      </div>
      <RunsChart />
      <RunHistory />
    </div>
  );
}

function AutomationCard({ automation }: { automation: Automation }) {
  const { state, toggleAutomation, runAutomation } = useStore();
  const last = latestRun(state.runs, automation.id);
  const stats = automationStats(state, automation.id);
  const running = last?.status === "Running";
  const TriggerIcon = TRIGGER_ICONS[automation.trigger];
  const switchId = `switch-${automation.id}`;

  return (
    <Panel className={cn("flex flex-col", !automation.enabled && "bg-muted/40")}>
      <div className="flex items-start justify-between gap-3 px-5 pt-5">
        <div className="min-w-0 space-y-1">
          <h3 className="leading-snug font-semibold">{automation.name}</h3>
          <p className="text-sm text-muted-foreground">{automation.description}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2 pt-0.5">
          <label htmlFor={switchId} className="text-xs font-medium text-muted-foreground">
            {automation.enabled ? "On" : "Off"}
          </label>
          <Switch id={switchId} checked={automation.enabled} onCheckedChange={() => toggleAutomation(automation.id)} aria-label={`${automation.name} is ${automation.enabled ? "on" : "off"}`} />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 px-5 pt-3">
        <span className="inline-flex h-5.5 items-center gap-1 rounded-md px-1.5 text-xs text-muted-foreground ring-1 ring-border ring-inset">
          <TriggerIcon className="size-3" aria-hidden />
          {automation.trigger}
        </span>
        <ToolBadge tool={automation.tool} />
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-3 border-t px-5 py-4 text-sm">
        <div className="min-w-0">
          <dt className="text-xs text-muted-foreground">Last run</dt>
          <dd className="mt-1 space-y-1">
            {last ? (
              <>
                <span className="block font-medium tabular-nums">
                  {formatDayMonth(last.startedAt)}, {formatTime(last.startedAt)}
                </span>
                <StatusBadge status={last.status} />
              </>
            ) : (
              <span className="text-muted-foreground">Never</span>
            )}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Success rate</dt>
          <dd className="mt-1 font-medium tabular-nums">{formatPercent(stats.successRate)}</dd>
          <dd className="text-xs text-muted-foreground tabular-nums">{plural(stats.total, "run")}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Hours saved to date</dt>
          <dd className="mt-1 font-medium tabular-nums">{formatNumber(stats.hoursSaved)}</dd>
          <dd className="text-xs text-muted-foreground tabular-nums">{automation.minutesSavedPerRun} min a run</dd>
        </div>
      </dl>
      <div className="mt-auto flex items-center justify-between gap-3 border-t px-5 py-3">
        <p className="min-w-0 truncate text-xs text-muted-foreground">{last?.message}</p>
        <Button size="sm" variant={last?.status === "Failed" ? "default" : "outline"} disabled={running || !automation.enabled} onClick={() => runAutomation(automation.id)} className="shrink-0">
          {running ? <Loader2 className="animate-spin" aria-hidden /> : <Play aria-hidden />}
          {running ? "Running…" : "Run now"}
        </Button>
      </div>
    </Panel>
  );
}

const chartConfig = {
  success: { label: "Successful", color: "var(--chart-1)" },
  failed: { label: "Failed", color: "var(--bad)" },
} satisfies ChartConfig;

function RunsChart() {
  const { state } = useStore();
  const data = runsPerDay(state.runs).map((d) => ({ ...d, label: formatDayMonth(d.date) }));
  return (
    <Panel>
      <PanelHeader title="Runs per day" description="Last 14 days. Weekends are quiet because most workflows follow the working week." />
      <div className="space-y-3 px-3 pb-5 sm:px-5">
        <ChartContainer config={chartConfig} className="aspect-auto h-[220px] w-full">
          <BarChart data={data} margin={{ top: 4, right: 4, left: -16, bottom: 0 }} accessibilityLayer>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={16} />
            <YAxis tickLine={false} axisLine={false} width={36} allowDecimals={false} />
            <ChartTooltip
              cursor={{ fill: "var(--muted)" }}
              content={
                <ChartTooltipContent
                  formatter={(value, name) => {
                    const key = name as keyof typeof chartConfig;
                    return <ValueRow label={chartConfig[key]?.label ?? String(name)} value={String(value)} color={chartConfig[key]?.color} />;
                  }}
                />
              }
            />
            <Bar dataKey="success" stackId="runs" fill="var(--color-success)" maxBarSize={28} />
            <Bar dataKey="failed" stackId="runs" fill="var(--color-failed)" radius={[3, 3, 0, 0]} maxBarSize={28} />
          </BarChart>
        </ChartContainer>
        <div className="px-2">
          <ChartKey items={[{ label: "Successful", color: chartConfig.success.color }, { label: "Failed", color: chartConfig.failed.color }]} />
        </div>
      </div>
    </Panel>
  );
}

const PAGE = 20;

function RunHistory() {
  const { state, runAutomation } = useStore();
  const [workflow, setWorkflow] = useState("all");
  const [status, setStatus] = useState("all");
  const [limit, setLimit] = useState(PAGE);
  const rows = useMemo(
    () =>
      state.runs
        .filter((r) => (workflow === "all" || r.automationId === workflow) && (status === "all" || r.status === status))
        .sort((a, b) => b.startedAt.localeCompare(a.startedAt)),
    [state.runs, workflow, status],
  );
  const nameOf = (id: string) => state.automations.find((a) => a.id === id)?.name ?? "Unknown";
  const filtersActive = workflow !== "all" || status !== "all";
  const clearFilters = () => {
    setWorkflow("all");
    setStatus("all");
  };

  return (
    <Panel>
      <PanelHeader title="Run history" description={`${plural(rows.length, "run")}, newest first. Times are UK time.`} />
      <div className="flex flex-col gap-3 border-y p-4 sm:flex-row sm:items-center">
        <FilterSelect label="Filter by workflow" value={workflow} onChange={setWorkflow} allLabel="All workflows" options={state.automations.map((a) => ({ value: a.id, label: a.name }))} />
        <FilterSelect
          label="Filter by status"
          value={status}
          onChange={setStatus}
          allLabel="All statuses"
          options={["Success", "Failed", "Running"].map((s) => ({ value: s, label: s }))}
        />
        {filtersActive && (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            Clear filters
          </Button>
        )}
      </div>
      {rows.length === 0 ? (
        <EmptyState title="No runs match these filters" action={<Button variant="outline" onClick={clearFilters}>Clear filters</Button>} />
      ) : (
        <>
          <Table className="min-w-[860px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-4">Workflow</TableHead>
                <TableHead>Started</TableHead>
                <TableHead className="text-right">Duration</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Result</TableHead>
                <TableHead className="pr-4 text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.slice(0, limit).map((r) => {
                const failed = r.status === "Failed";
                const automationRunning = state.runs.some((x) => x.automationId === r.automationId && x.status === "Running");
                return (
                  <TableRow key={r.id} className={cn(failed && "bg-bad-soft/70 hover:bg-bad-soft")}>
                    <TableCell className="py-2.5 pl-4 font-medium">{nameOf(r.automationId)}</TableCell>
                    <TableCell className="text-muted-foreground tabular-nums">
                      {formatDayMonth(r.startedAt)}, {formatTime(r.startedAt)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{r.status === "Running" ? "…" : formatDuration(r.durationSeconds)}</TableCell>
                    <TableCell>
                      <StatusBadge status={r.status} />
                    </TableCell>
                    <TableCell className={cn("max-w-[340px] truncate", failed ? "font-medium text-bad" : "text-muted-foreground")} title={r.message}>
                      {r.message}
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      {failed && (
                        <Button size="sm" variant="outline" disabled={automationRunning} onClick={() => runAutomation(r.automationId, { retry: true })}>
                          {automationRunning ? "Retrying…" : "Retry"}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <div className="flex items-center justify-between gap-3 border-t px-4 py-3">
            <p className="text-xs text-muted-foreground">
              Showing {Math.min(limit, rows.length)} of {rows.length}
            </p>
            {rows.length > limit && (
              <Button variant="outline" size="sm" onClick={() => setLimit((l) => l + PAGE)}>
                Show {Math.min(PAGE, rows.length - limit)} more
              </Button>
            )}
          </div>
        </>
      )}
    </Panel>
  );
}

"use client";

import { ClipboardCheck, PoundSterling, Timer, Users } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { KpiCard } from "@/components/shared/kpi-card";
import { useStore } from "@/lib/store";
import { CURRENT_WEEK, PREVIOUS_WEEK, TODAY_DATETIME } from "@/lib/constants";
import {
  failingAutomations,
  placementsKpi,
  previousWeekHoursToDate,
  receivablesKpi,
  timesheetCounts,
  weekHours,
} from "@/lib/metrics";
import { formatCurrencyWhole, formatDateTime, formatNumber, formatPercent, formatWeekLabel, listJoin, plural } from "@/lib/format";
import { HoursByRoleChart } from "./hours-by-role-chart";
import { RevenueChart } from "./revenue-chart";
import { NeedsAttention } from "./needs-attention";
import { AutomationImpact } from "./automation-impact";
import { RecentActivity } from "./recent-activity";

const signed = (n: number, unit = "") => `${n > 0 ? "+" : n < 0 ? "−" : ""}${formatNumber(Math.abs(n))}${unit}`;

export function OverviewView() {
  const { state } = useStore();
  const placements = placementsKpi(state);
  const hours = weekHours(state, CURRENT_WEEK);
  const lastWeekHours = previousWeekHoursToDate(state);
  const counts = timesheetCounts(state.timesheets, CURRENT_WEEK);
  const lastCounts = timesheetCounts(state.timesheets, PREVIOUS_WEEK);
  const awaiting = counts.Submitted + counts.Late;
  const lastAwaiting = lastCounts.Submitted + lastCounts.Late;
  const receivables = receivablesKpi(state);
  const overdueInvoices = state.invoices.filter((i) => i.status === "Overdue").length;
  const failing = failingAutomations(state).length;

  const problems = [
    counts.Late > 0 && `${plural(counts.Late, "timesheet")} ${counts.Late === 1 ? "is" : "are"} late`,
    overdueInvoices > 0 && `${plural(overdueInvoices, "invoice")} ${overdueInvoices === 1 ? "is" : "are"} overdue`,
    failing > 0 && `${plural(failing, "automation")} failed on ${failing === 1 ? "its" : "their"} last run`,
  ].filter((p): p is string => Boolean(p));
  const statusLine = problems.length ? `${capitalise(listJoin(problems))}.` : "Nothing needs your attention.";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div className="max-w-3xl space-y-1">
          <p className="text-sm font-medium text-primary">{formatWeekLabel(CURRENT_WEEK)}</p>
          <p className="text-xl leading-snug font-semibold tracking-tight text-balance sm:text-2xl">{statusLine}</p>
        </div>
        <p className="text-xs text-muted-foreground">Figures as of {formatDateTime(TODAY_DATETIME)}</p>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Active placements"
          value={String(placements.count)}
          icon={<Users aria-hidden />}
          sub={`${placements.onboarding} onboarding, ${placements.onLeave} on leave`}
          delta={{ change: placements.count - placements.previous, text: `${signed(placements.count - placements.previous)} vs last week`, higherIsBetter: true }}
        />
        <KpiCard
          label="Hours logged this week"
          value={formatNumber(hours.logged)}
          icon={<Timer aria-hidden />}
          sub={`of ${formatNumber(hours.contracted)} contracted to date (${formatPercent(hours.ratio)})`}
          delta={{
            change: Math.round((hours.logged - lastWeekHours.logged) * 10) / 10,
            text: `${signed(Math.round((hours.logged - lastWeekHours.logged) * 10) / 10, " h")} vs same days last week`,
            higherIsBetter: true,
          }}
        >
          <Progress value={Math.min(100, hours.ratio * 100)} aria-label="Hours logged against contracted hours" className="h-1.5" />
        </KpiCard>
        <KpiCard
          label="Timesheets awaiting action"
          value={String(awaiting)}
          icon={<ClipboardCheck aria-hidden />}
          sub={
            <span>
              {counts.Submitted} submitted, <span className={counts.Late ? "font-medium text-bad" : undefined}>{counts.Late} late</span>
            </span>
          }
          delta={{ change: awaiting - lastAwaiting, text: `${signed(awaiting - lastAwaiting)} vs last week (${lastAwaiting === 0 ? "all approved" : lastAwaiting})`, higherIsBetter: false }}
        />
        <KpiCard
          label="Unpaid invoices"
          value={formatCurrencyWhole(receivables.unpaid)}
          icon={<PoundSterling aria-hidden />}
          sub={
            <span className={receivables.overdue ? "font-medium text-bad" : undefined}>
              {receivables.overdue ? `${formatCurrencyWhole(receivables.overdue)} overdue` : "Nothing overdue"}
            </span>
          }
          delta={{
            change: Math.round(receivables.unpaid - receivables.previousUnpaid),
            text: `${receivables.unpaid >= receivables.previousUnpaid ? "+" : "−"}${formatCurrencyWhole(Math.abs(receivables.unpaid - receivables.previousUnpaid))} vs last week`,
            higherIsBetter: false,
          }}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <HoursByRoleChart />
          <RevenueChart />
        </div>
        <div className="space-y-6">
          <NeedsAttention />
          <AutomationImpact />
        </div>
      </div>

      <RecentActivity />
    </div>
  );
}

function capitalise(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

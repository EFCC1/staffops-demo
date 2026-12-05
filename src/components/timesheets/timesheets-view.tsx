"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Panel } from "@/components/shared/panel";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { FilterSelect } from "@/components/shared/table-bits";
import { useStore } from "@/lib/store";
import { CURRENT_WEEK, DAY_KEYS, DAY_LABELS, WORKDAYS_ELAPSED_THIS_WEEK } from "@/lib/constants";
import { clientName, daysLate, staffName, timesheetCounts, timesheetsForWeek } from "@/lib/metrics";
import { formatDayMonth, formatNumber, formatTime, formatWeekLabel, plural } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TimesheetStatus } from "@/types";

const STATUSES: TimesheetStatus[] = ["Approved", "Submitted", "Late", "Draft", "Rejected"];
const STATUS_ORDER: Record<TimesheetStatus, number> = { Late: 0, Rejected: 1, Draft: 2, Submitted: 3, Approved: 4 };

export function TimesheetsView() {
  const { state, approveTimesheets, sendReminder, openStaff } = useStore();
  const week = state.selectedWeek;
  const isCurrent = week === CURRENT_WEEK;
  const [statusFilter, setStatusFilter] = useState<TimesheetStatus | "all">("all");
  const [client, setClient] = useState("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);

  const counts = timesheetCounts(state.timesheets, week);
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return timesheetsForWeek(state.timesheets, week)
      .map((t) => ({ t, staff: staffName(state, t.staffId), client: clientName(state, t.clientId) }))
      .filter(
        (r) =>
          (statusFilter === "all" || r.t.status === statusFilter) &&
          (client === "all" || r.t.clientId === client) &&
          (!q || r.staff.toLowerCase().includes(q)),
      )
      .sort((a, b) => STATUS_ORDER[a.t.status] - STATUS_ORDER[b.t.status] || daysLate(b.t) - daysLate(a.t) || a.staff.localeCompare(b.staff));
  }, [state, week, statusFilter, client, query]);

  const approvableIds = rows.filter((r) => r.t.status === "Submitted").map((r) => r.t.id);
  const selectedIds = selected.filter((id) => approvableIds.includes(id));
  const allSelected = approvableIds.length > 0 && selectedIds.length === approvableIds.length;
  const someSelected = selectedIds.length > 0 && !allSelected;

  const filtersActive = statusFilter !== "all" || client !== "all" || query !== "";
  const clearFilters = () => {
    setStatusFilter("all");
    setClient("all");
    setQuery("");
  };

  const toggleRow = (id: string, checked: boolean) => setSelected((s) => (checked ? [...s, id] : s.filter((x) => x !== id)));
  const approveSelected = () => {
    approveTimesheets(selectedIds);
    setSelected([]);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold tracking-tight">{formatWeekLabel(week)}</h2>
        <p className="text-sm text-muted-foreground">
          {isCurrent
            ? "Hours are logged daily. Friday's hours are due by 18:00 today."
            : `All ${counts.total} timesheets for this week were approved.`}
        </p>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
        {STATUSES.map((s) => {
          const active = statusFilter === s;
          return (
            <button
              key={s}
              type="button"
              aria-pressed={active}
              onClick={() => setStatusFilter(active ? "all" : s)}
              className={cn(
                "flex items-center gap-3 rounded-xl border bg-card px-4 py-2.5 text-left outline-none transition-colors hover:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/50",
                active && "border-primary bg-teal-soft",
              )}
            >
              <StatusBadge status={s} />
              <span className="text-lg font-semibold tabular-nums">{counts[s]}</span>
            </button>
          );
        })}
      </div>

      <Panel>
        <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name" aria-label="Search timesheets by staff name" className="h-9 pl-8" />
          </div>
          <FilterSelect label="Filter by client" value={client} onChange={setClient} allLabel="All clients" options={state.clients.map((c) => ({ value: c.id, label: c.name }))} />
          {filtersActive && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              Clear filters
            </Button>
          )}
          <Button className="h-9 sm:ml-auto" disabled={selectedIds.length === 0} onClick={approveSelected}>
            Approve selected ({selectedIds.length})
          </Button>
        </div>

        {rows.length === 0 ? (
          <EmptyState title="No timesheets match these filters" description="Clear the filters to see every timesheet for this week." action={<Button variant="outline" onClick={clearFilters}>Clear filters</Button>} />
        ) : (
          <Table className="min-w-[980px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-10 pl-4">
                  <Checkbox
                    checked={allSelected ? true : someSelected ? "indeterminate" : false}
                    disabled={approvableIds.length === 0}
                    onCheckedChange={(c) => setSelected(c === true ? approvableIds : [])}
                    aria-label="Select all submitted timesheets"
                  />
                </TableHead>
                <TableHead>Staff</TableHead>
                <TableHead>Client</TableHead>
                {DAY_KEYS.map((d) => (
                  <TableHead key={d} className="w-14 text-right">
                    {DAY_LABELS[d]}
                  </TableHead>
                ))}
                <TableHead className="text-right">Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Submitted</TableHead>
                <TableHead className="pr-4 text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(({ t, staff, client: clientLabel }) => {
                const late = t.status === "Late";
                const reminded = state.remindedTimesheetIds.includes(t.id);
                const selectable = t.status === "Submitted";
                return (
                  <TableRow key={t.id} data-state={selectedIds.includes(t.id) ? "selected" : undefined} className={cn(late && "bg-bad-soft/70 hover:bg-bad-soft")}>
                    <TableCell className="pl-4">
                      {selectable && (
                        <Checkbox checked={selectedIds.includes(t.id)} onCheckedChange={(c) => toggleRow(t.id, c === true)} aria-label={`Select timesheet for ${staff}`} />
                      )}
                    </TableCell>
                    <TableCell className="py-2.5">
                      <button type="button" onClick={() => openStaff(t.staffId)} className="flex items-center gap-2.5 rounded-md text-left font-medium outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
                        <PersonAvatar name={staff} size="sm" />
                        {staff}
                      </button>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{clientLabel}</TableCell>
                    {DAY_KEYS.map((d, i) => {
                      const notYet = isCurrent && i >= WORKDAYS_ELAPSED_THIS_WEEK;
                      const missing = late && !notYet && t.hours[d] === 0;
                      return (
                        <TableCell key={d} className={cn("text-right tabular-nums", (notYet || t.hours[d] === 0) && "text-muted-foreground", missing && "font-medium text-bad")}>
                          {notYet ? <span aria-label="Not due yet">–</span> : missing ? "Missing" : formatNumber(t.hours[d])}
                        </TableCell>
                      );
                    })}
                    <TableCell className="text-right font-medium tabular-nums">{formatNumber(t.totalHours)}</TableCell>
                    <TableCell>
                      <div className="flex flex-col items-start gap-0.5">
                        <StatusBadge status={t.status} />
                        {late && <span className="text-xs font-medium text-bad">{plural(daysLate(t), "day")} late</span>}
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground tabular-nums">
                      {t.submittedAt ? `${formatDayMonth(t.submittedAt)}, ${formatTime(t.submittedAt)}` : "Not submitted"}
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      {t.status === "Submitted" && (
                        <Button size="sm" variant="outline" onClick={() => approveTimesheets([t.id])}>
                          Approve
                        </Button>
                      )}
                      {(t.status === "Late" || t.status === "Draft") && (
                        <Button size="sm" variant="outline" disabled={reminded} onClick={() => sendReminder(t.id)}>
                          {reminded ? "Reminder sent" : "Send reminder"}
                        </Button>
                      )}
                      {t.status === "Approved" && t.approvedAt && <span className="text-xs text-muted-foreground">Approved {formatDayMonth(t.approvedAt)}</span>}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
        <p className="border-t px-4 py-3 text-xs text-muted-foreground">
          Showing {rows.length} of {counts.total}.{isCurrent && " A dash means the day has not happened yet."}
        </p>
      </Panel>
    </div>
  );
}

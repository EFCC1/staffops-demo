"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table";
import { Panel } from "@/components/shared/panel";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { FilterSelect, SortableHead, UtilisationBar, type SortDir } from "@/components/shared/table-bits";
import { useStore } from "@/lib/store";
import { ROLES, staffRows, type StaffRow } from "@/lib/metrics";
import { formatDate, formatNumber, plural } from "@/lib/format";
import type { StaffStatus } from "@/types";

type SortKey = "name" | "role" | "client" | "status" | "hours" | "utilisation" | "start";
const STATUSES: StaffStatus[] = ["Active", "Onboarding", "On leave", "Bench"];

const sorters: Record<SortKey, (a: StaffRow, b: StaffRow) => number> = {
  name: (a, b) => a.staff.name.localeCompare(b.staff.name),
  role: (a, b) => a.staff.role.localeCompare(b.staff.role),
  client: (a, b) => a.clientName.localeCompare(b.clientName),
  status: (a, b) => STATUSES.indexOf(a.staff.status) - STATUSES.indexOf(b.staff.status),
  hours: (a, b) => a.hoursThisWeek - b.hoursThisWeek,
  utilisation: (a, b) => (a.utilisation ?? -1) - (b.utilisation ?? -1),
  start: (a, b) => a.staff.startDate.localeCompare(b.staff.startDate),
};

export function StaffView() {
  const { state, openStaff } = useStore();
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("all");
  const [status, setStatus] = useState("all");
  const [client, setClient] = useState("all");
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: "name", dir: "asc" });

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = staffRows(state).filter(
      (r) =>
        (!q || r.staff.name.toLowerCase().includes(q)) &&
        (role === "all" || r.staff.role === role) &&
        (status === "all" || r.staff.status === status) &&
        (client === "all" || (client === "bench" ? r.staff.clientId === null : r.staff.clientId === client)),
    );
    const sorted = [...filtered].sort(sorters[sort.key]);
    return sort.dir === "asc" ? sorted : sorted.reverse();
  }, [state, query, role, status, client, sort]);

  const filtersActive = query !== "" || role !== "all" || status !== "all" || client !== "all";
  const clearFilters = () => {
    setQuery("");
    setRole("all");
    setStatus("all");
    setClient("all");
  };
  const onSort = (key: SortKey) => setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }));

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold tracking-tight">{plural(state.staff.length, "staff member")}</h2>
        <p className="text-sm text-muted-foreground">Hours and utilisation are for this week to date. Select anyone to see their details.</p>
      </div>

      <Panel>
        <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name" aria-label="Search staff by name" className="h-9 pl-8" />
          </div>
          <FilterSelect label="Filter by role" value={role} onChange={setRole} allLabel="All roles" options={ROLES.map((r) => ({ value: r, label: r }))} />
          <FilterSelect label="Filter by status" value={status} onChange={setStatus} allLabel="All statuses" options={STATUSES.map((s) => ({ value: s, label: s }))} />
          <FilterSelect
            label="Filter by client"
            value={client}
            onChange={setClient}
            allLabel="All clients"
            options={[...state.clients.map((c) => ({ value: c.id, label: c.name })), { value: "bench", label: "On the bench" }]}
          />
          {filtersActive && (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="sm:ml-auto">
              Clear filters
            </Button>
          )}
        </div>

        {rows.length === 0 ? (
          <EmptyState title="No staff match these filters" description="Try a different name, or clear the filters to see everyone." action={<Button variant="outline" onClick={clearFilters}>Clear filters</Button>} />
        ) : (
          <Table className="min-w-[860px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <SortableHead label="Name" sortKey="name" sort={sort} onSort={onSort} className="pl-4" />
                <SortableHead label="Role" sortKey="role" sort={sort} onSort={onSort} />
                <SortableHead label="Client" sortKey="client" sort={sort} onSort={onSort} />
                <SortableHead label="Status" sortKey="status" sort={sort} onSort={onSort} />
                <SortableHead label="Hours this week" sortKey="hours" sort={sort} onSort={onSort} align="right" />
                <SortableHead label="Utilisation" sortKey="utilisation" sort={sort} onSort={onSort} align="right" />
                <SortableHead label="Start date" sortKey="start" sort={sort} onSort={onSort} align="right" className="pr-4" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.staff.id} className="cursor-pointer" onClick={() => openStaff(r.staff.id)}>
                  <TableCell className="py-2.5 pl-4">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openStaff(r.staff.id);
                      }}
                      className="flex items-center gap-3 rounded-md text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      <PersonAvatar name={r.staff.name} />
                      <span className="font-medium">{r.staff.name}</span>
                    </button>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{r.staff.role}</TableCell>
                  <TableCell className={r.staff.clientId ? undefined : "text-muted-foreground"}>{r.clientName}</TableCell>
                  <TableCell>
                    <StatusBadge status={r.staff.status} />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {r.timesheet ? (
                      <>
                        {formatNumber(r.hoursThisWeek)} <span className="text-muted-foreground">/ {formatNumber(r.expectedThisWeek)}</span>
                      </>
                    ) : (
                      <span className="text-muted-foreground">Not placed</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {r.utilisation !== null ? (
                      <UtilisationBar ratio={r.utilisation} />
                    ) : (
                      <span className="text-muted-foreground">{r.staff.status === "On leave" ? "On leave" : "None"}</span>
                    )}
                  </TableCell>
                  <TableCell className="pr-4 text-right tabular-nums">{formatDate(r.staff.startDate)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <p className="border-t px-4 py-3 text-xs text-muted-foreground">
          Showing {rows.length} of {state.staff.length}. Contracted hours to date count Monday to Thursday.
        </p>
      </Panel>
    </div>
  );
}


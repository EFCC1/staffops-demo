"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Panel } from "@/components/shared/panel";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { FilterSelect, SortableHead, type SortDir } from "@/components/shared/table-bits";
import { useStore } from "@/lib/store";
import { LATEST_BILLING_MONTH } from "@/lib/constants";
import { clientName, clientRows, daysOverdue, invoiceTotals, type ClientRow } from "@/lib/metrics";
import { formatCurrency, formatDate, formatNumber, formatPercent, formatPeriod, plural } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { InvoiceStatus } from "@/types";

const INVOICE_STATUSES: InvoiceStatus[] = ["Paid", "Sent", "Overdue", "Draft"];
type ClientSort = "name" | "city" | "staff" | "hours" | "billed" | "health";
const HEALTH_ORDER = { "At risk": 0, "Needs attention": 1, Healthy: 2 } as const;
const clientSorters: Record<ClientSort, (a: ClientRow, b: ClientRow) => number> = {
  name: (a, b) => a.client.name.localeCompare(b.client.name),
  city: (a, b) => a.client.city.localeCompare(b.client.city),
  staff: (a, b) => a.placedStaff.length - b.placedStaff.length,
  hours: (a, b) => a.hoursLatestMonth - b.hoursLatestMonth,
  billed: (a, b) => a.billedLatestMonth - b.billedLatestMonth,
  health: (a, b) => HEALTH_ORDER[a.client.accountHealth] - HEALTH_ORDER[b.client.accountHealth],
};

export function ClientsView() {
  const { state } = useStore();
  const unpaid = state.invoices.filter((i) => i.status === "Sent" || i.status === "Overdue").length;
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold tracking-tight">{plural(state.clients.length, "client")}</h2>
        <p className="text-sm text-muted-foreground">
          Hours and billing are for {LATEST_BILLING_MONTH.label}, the latest complete billing month. {plural(unpaid, "invoice")} unpaid.
        </p>
      </div>
      <Tabs defaultValue="clients" className="gap-4">
        <TabsList>
          <TabsTrigger value="clients">Clients</TabsTrigger>
          <TabsTrigger value="invoices">Invoices</TabsTrigger>
        </TabsList>
        <TabsContent value="clients">
          <ClientsTable />
        </TabsContent>
        <TabsContent value="invoices">
          <InvoicesTable />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ClientsTable() {
  const { state, openClient } = useStore();
  const [sort, setSort] = useState<{ key: ClientSort; dir: SortDir }>({ key: "health", dir: "asc" });
  const rows = useMemo(() => {
    const sorted = [...clientRows(state)].sort(clientSorters[sort.key]);
    return sort.dir === "asc" ? sorted : sorted.reverse();
  }, [state, sort]);
  const onSort = (key: ClientSort) => setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }));
  const month = LATEST_BILLING_MONTH.shortLabel;

  return (
    <Panel>
      <Table className="min-w-[860px]">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <SortableHead label="Client" sortKey="name" sort={sort} onSort={onSort} className="pl-4" />
            <SortableHead label="City" sortKey="city" sort={sort} onSort={onSort} />
            <SortableHead label="Placed staff" sortKey="staff" sort={sort} onSort={onSort} align="right" />
            <SortableHead label={`Hours in ${month}`} sortKey="hours" sort={sort} onSort={onSort} align="right" />
            <SortableHead label={`Billed for ${month}`} sortKey="billed" sort={sort} onSort={onSort} align="right" />
            <SortableHead label="Account health" sortKey="health" sort={sort} onSort={onSort} className="pr-4" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.client.id} className="cursor-pointer" onClick={() => openClient(r.client.id)}>
              <TableCell className="py-3 pl-4">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openClient(r.client.id);
                  }}
                  className="rounded-md text-left font-medium outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {r.client.name}
                </button>
                {r.client.status === "Paused" && <span className="ml-2 align-middle"><StatusBadge status="Paused" /></span>}
              </TableCell>
              <TableCell className="text-muted-foreground">{r.client.city}</TableCell>
              <TableCell className="text-right tabular-nums">{r.placedStaff.length}</TableCell>
              <TableCell className="text-right tabular-nums">
                {formatNumber(r.hoursLatestMonth)}
                {r.hoursChange !== null && Math.abs(r.hoursChange) >= 0.1 && (
                  <span className={cn("ml-1.5 text-xs", r.hoursChange < 0 ? "text-bad" : "text-good")}>
                    {r.hoursChange < 0 ? "down" : "up"} {formatPercent(Math.abs(r.hoursChange))}
                  </span>
                )}
              </TableCell>
              <TableCell className="text-right tabular-nums">{formatCurrency(r.billedLatestMonth)}</TableCell>
              <TableCell className="pr-4">
                <StatusBadge status={r.client.accountHealth} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className="border-t px-4 py-3 text-xs text-muted-foreground">Change in hours compares the average week with the month before. Select a client to see their team and invoices.</p>
    </Panel>
  );
}

function InvoicesTable() {
  const { state, markInvoicePaid, openClient } = useStore();
  const [status, setStatus] = useState("all");
  const rows = useMemo(
    () =>
      state.invoices
        .filter((i) => status === "all" || i.status === status)
        .sort((a, b) => b.issuedDate.localeCompare(a.issuedDate) || b.invoiceNumber.localeCompare(a.invoiceNumber)),
    [state.invoices, status],
  );
  const totals = invoiceTotals(rows);
  const counts = Object.fromEntries(INVOICE_STATUSES.map((s) => [s, state.invoices.filter((i) => i.status === s).length]));

  return (
    <Panel>
      <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center">
        <FilterSelect
          label="Filter by status"
          value={status}
          onChange={setStatus}
          allLabel="All statuses"
          options={INVOICE_STATUSES.map((s) => ({ value: s, label: `${s} (${counts[s]})` }))}
        />
        {status !== "all" && (
          <Button variant="ghost" size="sm" onClick={() => setStatus("all")}>
            Clear filter
          </Button>
        )}
        <p className="text-sm text-muted-foreground sm:ml-auto">Invoices are due 14 days after issue.</p>
      </div>
      {rows.length === 0 ? (
        <EmptyState
          title="No invoices match this filter"
          description={`There are no ${status.toLowerCase()} invoices right now.`}
          action={<Button variant="outline" onClick={() => setStatus("all")}>Clear filter</Button>}
        />
      ) : (
        <Table className="min-w-[1020px]">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="pl-4">Invoice</TableHead>
              <TableHead>Client</TableHead>
              <TableHead>Period</TableHead>
              <TableHead className="text-right">Hours</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="text-right">Issued</TableHead>
              <TableHead className="text-right">Due</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="pr-4 text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((inv) => {
              const overdue = inv.status === "Overdue";
              return (
                <TableRow key={inv.id} className={cn(overdue && "bg-bad-soft/70 hover:bg-bad-soft")}>
                  <TableCell className="py-3 pl-4 font-medium tabular-nums">{inv.invoiceNumber}</TableCell>
                  <TableCell>
                    <button type="button" onClick={() => openClient(inv.clientId)} className="rounded-md text-left outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
                      {clientName(state, inv.clientId)}
                    </button>
                  </TableCell>
                  <TableCell className="text-muted-foreground tabular-nums">{formatPeriod(inv.periodStart, inv.periodEnd)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatNumber(inv.hours)}</TableCell>
                  <TableCell className="text-right font-medium tabular-nums">{formatCurrency(inv.amount)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatDate(inv.issuedDate)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatDate(inv.dueDate)}</TableCell>
                  <TableCell>
                    <div className="flex flex-col items-start gap-0.5">
                      <StatusBadge status={inv.status} />
                      {overdue && <span className="text-xs font-medium text-bad">{plural(daysOverdue(inv), "day")} overdue</span>}
                      {inv.status === "Paid" && inv.paidDate && <span className="text-xs text-muted-foreground">Paid {formatDate(inv.paidDate)}</span>}
                    </div>
                  </TableCell>
                  <TableCell className="pr-4 text-right">
                    {(inv.status === "Sent" || overdue) && (
                      <Button size="sm" variant="outline" onClick={() => markInvoicePaid(inv.id)}>
                        Mark as paid
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
          <TableFooter>
            <TableRow className="hover:bg-transparent">
              <TableCell className="pl-4 font-semibold" colSpan={3}>
                Total ({plural(totals.count, "invoice")})
              </TableCell>
              <TableCell className="text-right font-semibold tabular-nums">{formatNumber(totals.hours)}</TableCell>
              <TableCell className="text-right font-semibold tabular-nums">{formatCurrency(totals.amount)}</TableCell>
              <TableCell colSpan={4} />
            </TableRow>
          </TableFooter>
        </Table>
      )}
    </Panel>
  );
}

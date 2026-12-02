"use client";

import { Mail } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { StatusBadge } from "@/components/shared/status-badge";
import { MiniBarChart } from "@/components/shared/charts";
import { useStore } from "@/lib/store";
import { billingMonthOf, clientMonthlyHours, daysOverdue, placedStaff } from "@/lib/metrics";
import { formatCurrency, formatDate, plural } from "@/lib/format";
import { DetailList, SHEET_CONTENT_CLASS, SheetSection } from "./detail-list";

export function ClientSheet() {
  const { state, openClient, openStaff, markInvoicePaid } = useStore();
  const client = state.clients.find((c) => c.id === state.openClientId);
  const team = client ? placedStaff(state.staff).filter((s) => s.clientId === client.id) : [];
  const monthly = client ? clientMonthlyHours(state, client.id) : [];
  const invoices = client ? state.invoices.filter((i) => i.clientId === client.id).sort((a, b) => b.issuedDate.localeCompare(a.issuedDate)) : [];

  return (
    <Sheet open={!!client} onOpenChange={(open) => !open && openClient(null)}>
      <SheetContent className={SHEET_CONTENT_CLASS}>
        {client && (
          <>
            <SheetHeader className="gap-3 px-5 pt-5 pb-5">
              <div className="pr-8">
                <SheetTitle className="text-lg font-semibold">{client.name}</SheetTitle>
                <SheetDescription>
                  {client.city}, client since {formatDate(client.startDate)}
                </SheetDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={client.status} />
                <StatusBadge status={client.accountHealth} />
              </div>
            </SheetHeader>

            <SheetSection
              title="Contact"
              action={
                <Button variant="outline" size="sm" asChild>
                  <a href={`mailto:${client.contactEmail}`}>
                    <Mail aria-hidden />
                    Email
                  </a>
                </Button>
              }
            >
              <DetailList
                items={[
                  { label: "Contact", value: client.contactName },
                  { label: "Email", value: client.contactEmail },
                  { label: "Bill rate", value: `${formatCurrency(client.billRatePerHour)} an hour` },
                  { label: "Account health", value: client.accountHealth },
                ]}
              />
            </SheetSection>

            <SheetSection title={`Placed staff (${team.length})`}>
              {team.length === 0 ? (
                <p className="text-sm text-muted-foreground">No staff placed with this client.</p>
              ) : (
                <ul className="divide-y rounded-lg border">
                  {team.map((s) => (
                    <li key={s.id}>
                      <button type="button" onClick={() => openStaff(s.id)} className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm hover:bg-muted/60">
                        <PersonAvatar name={s.name} size="sm" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{s.name}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {s.role}, {s.contractedHoursPerWeek} h a week
                          </span>
                        </span>
                        <StatusBadge status={s.status} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </SheetSection>

            <SheetSection title="Approved hours by billing month">
              <MiniBarChart data={monthly} xKey="month" yKey="hours" label="Hours" />
            </SheetSection>

            <SheetSection title={`Invoices (${invoices.length})`}>
              <ul className="divide-y rounded-lg border">
                {invoices.map((inv) => {
                  const overdueDays = daysOverdue(inv);
                  return (
                    <li key={inv.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2.5 text-sm">
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">{inv.invoiceNumber}</span>
                        <span className="block text-xs text-muted-foreground">
                          {billingMonthOf(inv)?.label}, due {formatDate(inv.dueDate)}
                          {inv.status === "Overdue" && <span className="text-bad">, {plural(overdueDays, "day")} overdue</span>}
                        </span>
                      </span>
                      <span className="font-medium tabular-nums">{formatCurrency(inv.amount)}</span>
                      <StatusBadge status={inv.status} />
                      {(inv.status === "Sent" || inv.status === "Overdue") && (
                        <Button size="xs" variant="outline" onClick={() => markInvoicePaid(inv.id)}>
                          Mark as paid
                        </Button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </SheetSection>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

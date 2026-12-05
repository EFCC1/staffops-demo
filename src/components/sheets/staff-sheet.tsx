"use client";

import { Mail } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { StatusBadge } from "@/components/shared/status-badge";
import { MiniBarChart } from "@/components/shared/charts";
import { useStore } from "@/lib/store";
import { expectedHours, staffWeeklyHours } from "@/lib/metrics";
import { formatCurrency, formatDate, formatHours, formatWeekShort } from "@/lib/format";
import { DetailList, SHEET_CONTENT_CLASS, SheetSection } from "./detail-list";

export function StaffSheet() {
  const { state, openStaff, openClient } = useStore();
  const person = state.staff.find((s) => s.id === state.openStaffId);
  const client = person?.clientId ? state.clients.find((c) => c.id === person.clientId) : undefined;
  const weekly = person ? staffWeeklyHours(state, person.id).map((w) => ({ week: formatWeekShort(w.week).replace("w/c ", ""), hours: w.hours })) : [];
  const recent = person
    ? state.timesheets
        .filter((t) => t.staffId === person.id)
        .sort((a, b) => b.weekStart.localeCompare(a.weekStart))
        .slice(0, 6)
    : [];

  return (
    <Sheet open={!!person} onOpenChange={(open) => !open && openStaff(null)}>
      <SheetContent className={SHEET_CONTENT_CLASS}>
        {person && (
          <>
            <SheetHeader className="gap-3 px-5 pt-5 pb-5">
              <div className="flex items-center gap-3 pr-8">
                <PersonAvatar name={person.name} size="lg" />
                <div className="min-w-0">
                  <SheetTitle className="text-lg font-semibold">{person.name}</SheetTitle>
                  <SheetDescription>{person.role}</SheetDescription>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={person.status} />
                <Button variant="outline" size="sm" asChild>
                  <a href={`mailto:${person.email}`}>
                    <Mail aria-hidden />
                    Email
                  </a>
                </Button>
              </div>
            </SheetHeader>

            <SheetSection title="Details">
              <DetailList
                items={[
                  {
                    label: "Current client",
                    value: client ? (
                      <button type="button" className="truncate text-left text-primary underline-offset-4 hover:underline" onClick={() => openClient(client.id)}>
                        {client.name}
                      </button>
                    ) : (
                      "On the bench"
                    ),
                  },
                  { label: "Start date", value: formatDate(person.startDate) },
                  { label: "Contracted hours", value: `${person.contractedHoursPerWeek} h a week` },
                  { label: "Pay rate", value: `${formatCurrency(person.payRatePerHour)} an hour` },
                  { label: "Time zone", value: "Pakistan (PKT), works UK hours" },
                  { label: "Email", value: person.email },
                ]}
              />
            </SheetSection>

            {person.skills.length > 0 && (
              <SheetSection title="Skills">
                <ul className="flex flex-wrap gap-1.5">
                  {person.skills.map((skill) => (
                    <li key={skill} className="rounded-md bg-muted px-2 py-1 text-xs font-medium">
                      {skill}
                    </li>
                  ))}
                </ul>
              </SheetSection>
            )}

            <SheetSection title="Hours, last 6 weeks">
              {person.clientId ? (
                <>
                  <MiniBarChart
                    data={weekly}
                    xKey="week"
                    yKey="hours"
                    label="Hours"
                    reference={person.contractedHoursPerWeek}
                    referenceLabel={`Contracted ${person.contractedHoursPerWeek} h`}
                  />
                  <p className="text-xs text-muted-foreground">This week is to date (Monday to Thursday).</p>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">No hours logged. {person.name.split(" ")[0]} is on the bench and ready for a new placement.</p>
              )}
            </SheetSection>

            <SheetSection title="Recent timesheets">
              {recent.length === 0 ? (
                <p className="text-sm text-muted-foreground">No timesheets yet.</p>
              ) : (
                <ul className="divide-y rounded-lg border">
                  {recent.map((t) => (
                    <li key={t.id} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
                      <span>{formatWeekShort(t.weekStart)}</span>
                      <span className="ml-auto text-muted-foreground tabular-nums">
                        {formatHours(t.totalHours)} of {formatHours(expectedHours(t, person))}
                      </span>
                      <StatusBadge status={t.status} />
                    </li>
                  ))}
                </ul>
              )}
            </SheetSection>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

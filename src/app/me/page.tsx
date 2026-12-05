import type { Metadata } from "next";
import Link from "next/link";
import { CalendarClock, UserX } from "lucide-react";
import { StatusBadge } from "@/components/shared/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { firstName, requireEmployee } from "@/lib/auth";
import type { Database } from "@/lib/database.types";
import { formatDate, formatDayMonth, formatNumber, formatTime, formatWeekShort } from "@/lib/format";
import { addDays, deadlineFor, formatDeadline, isAfter, londonNow, weekStartOf } from "@/lib/live/time";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "My work",
  description: "Your timesheets, their status and your notifications.",
};

type TimesheetStatus = Database["public"]["Enums"]["timesheet_status"];

const STATUS_LABEL: Record<TimesheetStatus, string> = {
  draft: "Draft",
  submitted: "Submitted",
  approved: "Approved",
  rejected: "Rejected",
};

function hoursLogged(hours: number) {
  if (hours <= 0) return "No hours logged yet";
  return `${formatNumber(hours)} ${hours === 1 ? "hour" : "hours"} logged`;
}

export default async function MyWorkPage() {
  const user = await requireEmployee();
  const supabase = await createClient();

  const { data: staff } = await supabase
    .from("staff")
    .select("id, employment_status")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!staff) {
    return (
      <EmptyState icon={<UserX className="size-6" aria-hidden />} title="Your account is not linked to a staff record">
        Ask your manager to check that your staff record uses <span className="font-medium text-foreground [overflow-wrap:anywhere]">{user.email}</span>.
      </EmptyState>
    );
  }

  const now = londonNow();
  const weekStart = weekStartOf(now.date);
  const weekEnd = addDays(weekStart, 6);

  const [{ data: placements }, { data: settings }, { data: timesheets }, { data: notifications }] = await Promise.all([
    supabase.rpc("get_my_placements"),
    supabase.from("settings").select("timesheet_deadline_dow, timesheet_deadline_time").maybeSingle(),
    supabase
      .from("timesheets")
      .select("id, placement_id, week_start, status, total_hours, submitted_at, rejection_reason")
      .eq("staff_id", staff.id)
      .order("week_start", { ascending: false })
      .limit(60),
    supabase
      .from("notifications")
      .select("id, subject, body, link_path, read_at, created_at")
      .eq("recipient_profile_id", user.id)
      .eq("channel", "in_app")
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  const deadline = deadlineFor(weekStart, settings?.timesheet_deadline_dow ?? 5, settings?.timesheet_deadline_time ?? "17:00");
  const deadlineText = formatDeadline(deadline);
  const pastDeadline = isAfter(now, deadline);
  const onLeave = staff.employment_status === "on_leave";

  const allPlacements = placements ?? [];
  const placementById = new Map(allPlacements.map((p) => [p.placement_id, p]));
  const sheets = timesheets ?? [];

  // One card per placement that is active at some point this week.
  const thisWeek = allPlacements
    .filter((p) => p.status === "active" && p.start_date <= weekEnd && (!p.end_date || p.end_date >= weekStart))
    .map((p) => ({ placement: p, sheet: sheets.find((s) => s.placement_id === p.placement_id && s.week_start === weekStart) }));

  const history = sheets.filter((s) => s.week_start < weekStart).slice(0, 20);
  const returned = sheets.filter((s) => s.status === "rejected").length;
  const due = thisWeek.filter(({ sheet }) => !sheet || sheet.status === "draft").length;

  let statusLine: string;
  if (onLeave) statusLine = "You are on leave, so no timesheet is due this week.";
  else if (returned > 0)
    statusLine = `${returned} ${returned === 1 ? "timesheet was" : "timesheets were"} returned to you. Fix ${returned === 1 ? "it" : "them"} and submit ${returned === 1 ? "it" : "them"} again.`;
  else if (due > 0)
    statusLine = `Week commencing ${formatDate(weekStart)}. ${due === 1 ? "Your timesheet is" : `${due} timesheets are`} due by ${deadlineText}.`;
  else statusLine = `Week commencing ${formatDate(weekStart)}. Your timesheets for this week are submitted.`;

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">Hello, {firstName(user)}</h1>
        <p className={cn("max-w-2xl text-[15px] leading-relaxed", returned > 0 || (due > 0 && pastDeadline) ? "text-foreground" : "text-muted-foreground")}>
          {statusLine}
        </p>
      </div>

      {!onLeave && (
        <section aria-labelledby="this-week" className="flex flex-col gap-4">
          <SectionHeading id="this-week" title="This week">
            {thisWeek.length > 0 ? `One timesheet for each client you work with. Due ${deadlineText}.` : null}
          </SectionHeading>
          {thisWeek.length === 0 ? (
            <EmptyState icon={<CalendarClock className="size-6" aria-hidden />} title="You are not placed with a client yet" compact>
              When your manager places you with a client, your timesheet for that client will appear here.
            </EmptyState>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {thisWeek.map(({ placement, sheet }) => {
                const status = sheet ? STATUS_LABEL[sheet.status] : "Not started";
                const overdue = pastDeadline && (!sheet || sheet.status === "draft");
                return (
                  <li key={placement.placement_id} className="flex flex-col gap-4 rounded-xl bg-card p-5 shadow-xs ring-1 ring-border">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate text-[15px] font-semibold">{placement.client_business_name}</h3>
                        <p className="truncate text-sm text-muted-foreground">
                          {placement.role_title}, {placement.client_city}
                        </p>
                      </div>
                      <StatusBadge status={status} />
                    </div>
                    <p className="text-sm text-foreground tabular-nums">{hoursLogged(Number(sheet?.total_hours ?? 0))}</p>
                    {sheet?.status === "rejected" && sheet.rejection_reason && (
                      <p className="rounded-lg bg-bad-soft px-3 py-2 text-[13px] text-bad">Reason: {sheet.rejection_reason}</p>
                    )}
                    {overdue && <p className="text-[13px] font-medium text-bad">Due {deadlineText}: overdue</p>}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-labelledby="history" className="flex min-w-0 flex-col gap-4">
          <SectionHeading id="history" title="History">
            Your timesheets from earlier weeks.
          </SectionHeading>
          {history.length === 0 ? (
            <p className="rounded-xl bg-card px-5 py-8 text-center text-sm text-muted-foreground ring-1 ring-border">
              No past timesheets yet. Each week&apos;s timesheet will appear here once the week is over.
            </p>
          ) : (
            <div className="overflow-hidden rounded-xl bg-card ring-1 ring-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-5">Week</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead className="text-right">Hours</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="pr-5">Submitted</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {history.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="pl-5 whitespace-nowrap">{formatWeekShort(s.week_start)}</TableCell>
                      <TableCell className="max-w-48 truncate">{placementById.get(s.placement_id)?.client_business_name ?? "Former client"}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatNumber(Number(s.total_hours))}</TableCell>
                      <TableCell>
                        <StatusBadge status={STATUS_LABEL[s.status]} />
                      </TableCell>
                      <TableCell className="pr-5 whitespace-nowrap text-muted-foreground">{s.submitted_at ? formatDate(s.submitted_at) : "Not submitted"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </section>

        <section aria-labelledby="notifications" className="flex flex-col gap-4">
          <SectionHeading id="notifications" title="Notifications" />
          {(notifications ?? []).length === 0 ? (
            <p className="rounded-xl bg-card px-5 py-8 text-center text-sm text-muted-foreground ring-1 ring-border">
              No notifications yet. Approvals, returned timesheets and reminders will appear here.
            </p>
          ) : (
            <ul className="divide-y rounded-xl bg-card ring-1 ring-border">
              {(notifications ?? []).map((n) => {
                const inner = (
                  <>
                    <span className={cn("block text-sm", n.read_at ? "font-medium" : "font-semibold")}>
                      {n.subject}
                      {!n.read_at && <span className="sr-only"> (unread)</span>}
                    </span>
                    <span className="mt-0.5 line-clamp-2 block text-[13px] text-muted-foreground">{n.body}</span>
                    <span className="mt-1 block text-xs text-muted-foreground tabular-nums">
                      {formatDayMonth(n.created_at)}, {formatTime(n.created_at)}
                    </span>
                  </>
                );
                return (
                  <li key={n.id} className="relative">
                    {!n.read_at && <span aria-hidden className="absolute top-5 left-2 size-1.5 rounded-full bg-primary" />}
                    {n.link_path ? (
                      <Link href={n.link_path} className="block px-5 py-3.5 outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50">
                        {inner}
                      </Link>
                    ) : (
                      <div className="px-5 py-3.5">{inner}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function SectionHeading({ id, title, children }: { id: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <h2 id={id} className="text-lg font-semibold tracking-tight">
        {title}
      </h2>
      {children && <p className="text-sm text-muted-foreground">{children}</p>}
    </div>
  );
}

function EmptyState({
  icon,
  title,
  children,
  compact,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
  compact?: boolean;
}) {
  const Heading = compact ? "h3" : "h1";
  return (
    <div className={cn("flex flex-col items-center gap-3 rounded-xl bg-card px-6 text-center ring-1 ring-border", compact ? "py-10" : "py-16")}>
      <span className="grid size-12 place-items-center rounded-full bg-teal-wash text-primary">{icon}</span>
      <Heading className="text-lg font-semibold tracking-tight">{title}</Heading>
      <p className="max-w-md text-sm leading-relaxed text-muted-foreground">{children}</p>
    </div>
  );
}

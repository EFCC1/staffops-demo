// Writes the weekly report from the data with plain templates. No AI calls.
import { CURRENT_WEEK, TODAY_ISO } from "./constants";
import { addDays, isBefore, isOnOrBefore } from "./dates";
import {
  automationImpact,
  clientName,
  clientRows,
  daysLate,
  daysOverdue,
  failingAutomations,
  staffName,
  timesheetCounts,
  timesheetsForWeek,
  weekHours,
  type DataState,
} from "./metrics";
import { formatCurrency, formatDate, formatDayMonth, formatNumber, formatPercent, formatWeekLabel, listJoin, plural } from "./format";

export interface WeeklyReport {
  title: string;
  headline: string;
  sections: { heading: "Wins" | "Issues" | "Next week"; items: string[] }[];
}

export function buildWeeklyReport(state: DataState, week: string): WeeklyReport {
  const isCurrent = week === CURRENT_WEEK;
  const weekEnd = addDays(week, 6);
  // For the week in progress, "as of" is today; for past weeks it is the Sunday.
  const asOf = isCurrent ? TODAY_ISO : weekEnd;
  const hours = weekHours(state, week);
  const rows = timesheetsForWeek(state.timesheets, week);
  const clientCount = new Set(rows.filter((t) => t.totalHours > 0).map((t) => t.clientId)).size;
  const counts = timesheetCounts(state.timesheets, week);
  const impact = automationImpact(state, week);

  const headline = isCurrent
    ? `This week the team has logged ${formatNumber(hours.logged)} hours across ${clientCount} clients so far, ${formatPercent(hours.ratio)} of contracted hours to date.`
    : `This week the team logged ${formatNumber(hours.logged)} hours across ${clientCount} clients, ${formatPercent(hours.ratio)} of contracted hours.`;

  // ---------- Wins ----------
  const wins: string[] = [];
  if (isCurrent) {
    const inOnTime = counts.Approved + counts.Submitted;
    wins.push(`${inOnTime} of ${counts.total} timesheets are in and up to date.`);
  } else {
    const lastApproval = rows.map((t) => t.approvedAt).filter((d): d is string => !!d).sort().pop();
    wins.push(`All ${counts.total} timesheets were approved${lastApproval ? ` by ${formatDate(lastApproval)}` : ""}.`);
  }
  const paid = state.invoices.filter((i) => i.paidDate && !isBefore(i.paidDate, week) && isOnOrBefore(i.paidDate, weekEnd));
  if (paid.length) {
    const total = paid.reduce((s, i) => s + i.amount, 0);
    wins.push(`${plural(paid.length, "invoice")} paid, worth ${formatCurrency(total)}.`);
  }
  const issued = state.invoices.filter((i) => !isBefore(i.issuedDate, week) && isOnOrBefore(i.issuedDate, weekEnd));
  if (issued.length) {
    wins.push(`${plural(issued.length, "invoice")} sent to clients, worth ${formatCurrency(issued.reduce((s, i) => s + i.amount, 0))}.`);
  }
  if (impact.runs) {
    wins.push(`Automations ran ${impact.runs} times and saved about ${formatNumber(impact.hoursSaved)} hours of admin.`);
  }
  const starters = state.staff.filter((s) => !isBefore(s.startDate, week) && isOnOrBefore(s.startDate, weekEnd));
  starters.forEach((s) => wins.push(`${s.name} started with ${clientName(state, s.clientId)}.`));

  // ---------- Issues and next steps ----------
  const issues: string[] = [];
  const next: string[] = [];

  const late = rows.filter((t) => t.status === "Late").sort((a, b) => daysLate(b) - daysLate(a));
  if (late.length) {
    issues.push(`Late timesheets: ${listJoin(late.map((t) => `${staffName(state, t.staffId)} (${plural(daysLate(t), "day")})`))}.`);
    next.push(`Get the missing hours from ${listJoin(late.map((t) => staffName(state, t.staffId).split(" ")[0]))} by Monday 12:00.`);
  }
  const drafts = rows.filter((t) => t.status === "Draft");
  if (drafts.length) {
    issues.push(`Not yet submitted: ${listJoin(drafts.map((t) => staffName(state, t.staffId)))}.`);
  }

  const overdue = isCurrent
    ? state.invoices.filter((i) => i.status === "Overdue")
    : state.invoices.filter((i) => isBefore(i.dueDate, asOf) && isOnOrBefore(i.issuedDate, asOf) && (!i.paidDate || isBefore(asOf, i.paidDate)));
  overdue.forEach((i) => {
    const days = isCurrent ? daysOverdue(i) : daysOverdue(i, asOf);
    issues.push(`Overdue: ${clientName(state, i.clientId)}, ${i.invoiceNumber}, ${formatCurrency(i.amount)} (${plural(days, "day")} late).`);
    next.push(`Chase ${clientName(state, i.clientId)} for ${i.invoiceNumber}, ${formatCurrency(i.amount)} overdue.`);
  });

  if (isCurrent) {
    const failing = failingAutomations(state);
    if (failing.length) {
      issues.push(`Failed automations: ${listJoin(failing.map((f) => `${f.automation.name} (${f.run.message.replace(/^Failed: /, "").split(",")[0]})`))}.`);
      failing.forEach((f) => next.push(`Fix and re-run ${f.automation.name}.`));
    }
  } else {
    const failedRuns = state.runs.filter((r) => r.status === "Failed" && r.startedAt.slice(0, 10) >= week && r.startedAt.slice(0, 10) <= weekEnd);
    failedRuns.forEach((r) => {
      const name = state.automations.find((a) => a.id === r.automationId)?.name ?? "An automation";
      issues.push(`${name} failed on ${formatDayMonth(r.startedAt)}: ${r.message.replace(/^Failed: /, "")}.`);
    });
  }

  const under = rows.filter((t) => {
    const person = state.staff.find((s) => s.id === t.staffId);
    if (!person || person.status !== "Active" || t.status === "Late" || t.status === "Draft") return false;
    const expected = isCurrent ? (person.contractedHoursPerWeek * 4) / 5 : person.contractedHoursPerWeek;
    return t.totalHours / expected < 0.75;
  });
  under.forEach((t) => {
    const person = state.staff.find((s) => s.id === t.staffId)!;
    const expected = isCurrent ? (person.contractedHoursPerWeek * 4) / 5 : person.contractedHoursPerWeek;
    issues.push(`${person.name} logged ${formatNumber(t.totalHours)} of ${formatNumber(expected)} contracted hours${isCurrent ? " to date" : ""} at ${clientName(state, t.clientId)}.`);
    next.push(`Find more work for ${person.name.split(" ")[0]}, or offer the spare hours to another client.`);
  });

  if (isCurrent) {
    clientRows(state)
      .filter((r) => r.client.accountHealth === "At risk")
      .forEach((r) => {
        const drop = r.hoursChange !== null && r.hoursChange < 0 ? ` after a ${formatPercent(Math.abs(r.hoursChange))} drop in weekly hours` : "";
        next.push(`Review the account with ${r.client.name}${drop}.`);
      });
    state.staff
      .filter((s) => s.status === "Bench")
      .forEach((s) => next.push(`Place ${s.name}, on the bench and ready to start.`));
  }

  if (!issues.length) issues.push("No issues this week.");
  if (!next.length) next.push("Nothing outstanding. Keep the current routine.");

  return {
    title: `Weekly report: ${formatWeekLabel(week).replace("Week commencing", "week commencing")}`,
    headline,
    sections: [
      { heading: "Wins", items: wins },
      { heading: "Issues", items: issues },
      { heading: "Next week", items: next },
    ],
  };
}

export function reportToPlainText(report: WeeklyReport): string {
  const lines = [report.title, "", report.headline];
  for (const section of report.sections) {
    lines.push("", section.heading, ...section.items.map((i) => `- ${i}`));
  }
  lines.push("", "Prepared with StaffOps (demo, sample data).");
  return lines.join("\n");
}

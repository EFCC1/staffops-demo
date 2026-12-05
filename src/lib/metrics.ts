// Every KPI, total and chart series is calculated here from the data. Nothing is hardcoded.
import type { ActivityItem, Automation, AutomationRun, Client, Invoice, Role, Staff, Timesheet } from "@/types";
import {
  BILLING_MONTHS,
  CURRENT_WEEK,
  DAY_KEYS,
  LATEST_BILLING_MONTH,
  PREVIOUS_WEEK,
  TODAY_ISO,
  VISIBLE_WEEKS,
  WORKDAYS_ELAPSED_THIS_WEEK,
  type BillingMonth,
} from "./constants";
import { addDays, daysBetween, isBefore, isOnOrBefore } from "./dates";

export interface DataState {
  staff: Staff[];
  clients: Client[];
  timesheets: Timesheet[];
  invoices: Invoice[];
  automations: Automation[];
  runs: AutomationRun[];
  activity: ActivityItem[];
}

export const ROLES: Role[] = ["Software Developer", "Bookkeeper", "Accountant", "Virtual Assistant"];

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const round1 = (n: number) => Math.round(n * 10) / 10;
const round2 = (n: number) => Math.round(n * 100) / 100;

// ---------- Lookups ----------
export function byId<T extends { id: string }>(items: T[]): Map<string, T> {
  return new Map(items.map((i) => [i.id, i]));
}

export function staffName(state: DataState, id: string): string {
  return state.staff.find((s) => s.id === id)?.name ?? "Unknown";
}

export function clientName(state: DataState, id: string | null): string {
  if (!id) return "On the bench";
  return state.clients.find((c) => c.id === id)?.name ?? "Unknown";
}

// ---------- Weeks and hours ----------
export function isCurrentWeek(week: string): boolean {
  return week === CURRENT_WEEK;
}

export function weekEndISO(week: string): string {
  return addDays(week, 6);
}

export function timesheetsForWeek(timesheets: Timesheet[], week: string): Timesheet[] {
  return timesheets.filter((t) => t.weekStart === week);
}

/** Hours a timesheet is expected to show: pro-rated for the week in progress, zero for approved leave. */
export function expectedHours(t: Timesheet, person: Staff | undefined): number {
  if (!person) return 0;
  if (isCurrentWeek(t.weekStart)) {
    if (person.status === "On leave") return 0;
    return (person.contractedHoursPerWeek * WORKDAYS_ELAPSED_THIS_WEEK) / 5;
  }
  return person.contractedHoursPerWeek;
}

/** Hours logged Monday to the given day index (inclusive). Used for like-for-like comparisons. */
export function hoursThrough(t: Timesheet, lastDayIndex: number): number {
  return sum(DAY_KEYS.slice(0, lastDayIndex + 1).map((k) => t.hours[k]));
}

export interface WeekHours {
  logged: number;
  contracted: number;
  ratio: number;
}

export function weekHours(state: DataState, week: string): WeekHours {
  const staffMap = byId(state.staff);
  const rows = timesheetsForWeek(state.timesheets, week);
  const logged = sum(rows.map((t) => t.totalHours));
  const contracted = sum(rows.map((t) => expectedHours(t, staffMap.get(t.staffId))));
  return { logged: round1(logged), contracted: round1(contracted), ratio: contracted ? logged / contracted : 0 };
}

/** Last week's hours over the same days that have passed this week (Mon to Thu). */
export function previousWeekHoursToDate(state: DataState): WeekHours {
  const staffMap = byId(state.staff);
  const rows = timesheetsForWeek(state.timesheets, PREVIOUS_WEEK);
  const logged = sum(rows.map((t) => hoursThrough(t, WORKDAYS_ELAPSED_THIS_WEEK - 1)));
  const contracted = sum(rows.map((t) => ((staffMap.get(t.staffId)?.contractedHoursPerWeek ?? 0) * WORKDAYS_ELAPSED_THIS_WEEK) / 5));
  return { logged: round1(logged), contracted: round1(contracted), ratio: contracted ? logged / contracted : 0 };
}

/** Number of past working days in the current week with no hours. */
export function daysLate(t: Timesheet): number {
  if (t.status !== "Late") return 0;
  return DAY_KEYS.slice(0, WORKDAYS_ELAPSED_THIS_WEEK).filter((k) => t.hours[k] === 0).length;
}

export function timesheetCounts(timesheets: Timesheet[], week: string) {
  const rows = timesheetsForWeek(timesheets, week);
  return {
    Approved: rows.filter((t) => t.status === "Approved").length,
    Submitted: rows.filter((t) => t.status === "Submitted").length,
    Late: rows.filter((t) => t.status === "Late").length,
    Draft: rows.filter((t) => t.status === "Draft").length,
    Rejected: rows.filter((t) => t.status === "Rejected").length,
    total: rows.length,
  };
}

// ---------- Placements ----------
export function placedStaff(staff: Staff[]): Staff[] {
  return staff.filter((s) => s.clientId && s.status !== "Bench");
}

export function placementsKpi(state: DataState) {
  const current = placedStaff(state.staff);
  const lastWeekEnd = addDays(PREVIOUS_WEEK, 4);
  const previous = current.filter((s) => isOnOrBefore(s.startDate, lastWeekEnd));
  return {
    count: current.length,
    previous: previous.length,
    onboarding: current.filter((s) => s.status === "Onboarding").length,
    onLeave: current.filter((s) => s.status === "On leave").length,
  };
}

// ---------- Staff rows ----------
export interface StaffRow {
  staff: Staff;
  clientName: string;
  hoursThisWeek: number;
  expectedThisWeek: number;
  utilisation: number | null;
  timesheet: Timesheet | undefined;
}

export function staffRows(state: DataState, week: string = CURRENT_WEEK): StaffRow[] {
  return state.staff.map((s) => {
    const timesheet = state.timesheets.find((t) => t.staffId === s.id && t.weekStart === week);
    const hours = timesheet?.totalHours ?? 0;
    const expected = timesheet ? expectedHours(timesheet, s) : 0;
    return {
      staff: s,
      clientName: clientName(state, s.clientId),
      hoursThisWeek: hours,
      expectedThisWeek: expected,
      utilisation: expected > 0 ? hours / expected : null,
      timesheet,
    };
  });
}

export function staffWeeklyHours(state: DataState, staffId: string) {
  return VISIBLE_WEEKS.map((week) => {
    const t = state.timesheets.find((x) => x.staffId === staffId && x.weekStart === week);
    return { week, hours: t?.totalHours ?? 0 };
  });
}

/** Under-utilised: placed staff who logged under 75% of contracted hours in the last full week. */
export function underUtilised(state: DataState) {
  return state.staff
    .filter((s) => s.status === "Active" && s.clientId)
    .map((s) => {
      const t = state.timesheets.find((x) => x.staffId === s.id && x.weekStart === PREVIOUS_WEEK);
      const logged = t?.totalHours ?? 0;
      return { staff: s, logged, contracted: s.contractedHoursPerWeek, ratio: logged / s.contractedHoursPerWeek };
    })
    .filter((x) => x.ratio < 0.75);
}

// ---------- Hours by role ----------
export type RoleKey = "developer" | "bookkeeper" | "accountant" | "assistant";
export const ROLE_KEYS: Record<Role, RoleKey> = {
  "Software Developer": "developer",
  Bookkeeper: "bookkeeper",
  Accountant: "accountant",
  "Virtual Assistant": "assistant",
};

export function hoursByRoleByWeek(state: DataState) {
  const staffMap = byId(state.staff);
  return VISIBLE_WEEKS.map((week) => {
    const row: Record<RoleKey, number> & { week: string; total: number } = {
      week,
      developer: 0,
      bookkeeper: 0,
      accountant: 0,
      assistant: 0,
      total: 0,
    };
    for (const t of timesheetsForWeek(state.timesheets, week)) {
      const role = staffMap.get(t.staffId)?.role;
      if (!role) continue;
      row[ROLE_KEYS[role]] += t.totalHours;
      row.total += t.totalHours;
    }
    (Object.keys(ROLE_KEYS) as Role[]).forEach((r) => (row[ROLE_KEYS[r]] = round1(row[ROLE_KEYS[r]])));
    row.total = round1(row.total);
    return row;
  });
}

// ---------- Billing ----------
export function billingMonthOf(invoice: Invoice): BillingMonth | undefined {
  return BILLING_MONTHS.find((m) => m.weeks[0] === invoice.periodStart);
}

/** Approved hours and staff cost for a client (or all clients) in a billing month. */
export function approvedHoursInMonth(state: DataState, month: BillingMonth, clientId?: string) {
  const staffMap = byId(state.staff);
  const rows = state.timesheets.filter(
    (t) => month.weeks.includes(t.weekStart) && t.status === "Approved" && (!clientId || t.clientId === clientId),
  );
  return {
    hours: round1(sum(rows.map((t) => t.totalHours))),
    staffCost: round2(sum(rows.map((t) => t.totalHours * (staffMap.get(t.staffId)?.payRatePerHour ?? 0)))),
  };
}

export function monthlyFinance(state: DataState) {
  return BILLING_MONTHS.map((month) => {
    const revenue = round2(sum(state.invoices.filter((i) => billingMonthOf(i)?.key === month.key).map((i) => i.amount)));
    const { staffCost, hours } = approvedHoursInMonth(state, month);
    const margin = round2(revenue - staffCost);
    return { month: month.shortLabel, label: month.label, revenue, staffCost, margin, marginRatio: revenue ? margin / revenue : 0, hours };
  });
}

export function isUnpaid(i: Invoice): boolean {
  return i.status === "Sent" || i.status === "Overdue";
}

export function daysOverdue(i: Invoice, today: string = TODAY_ISO): number {
  if (!isUnpaid(i)) return 0;
  return Math.max(0, daysBetween(i.dueDate, today));
}

/** Unpaid and overdue totals as they stood at the end of a given date. */
export function receivablesAsOf(invoices: Invoice[], date: string) {
  const open = invoices.filter((i) => i.status !== "Draft" && isOnOrBefore(i.issuedDate, date) && (!i.paidDate || isBefore(date, i.paidDate)));
  const overdue = open.filter((i) => isBefore(i.dueDate, date));
  return {
    unpaid: round2(sum(open.map((i) => i.amount))),
    overdue: round2(sum(overdue.map((i) => i.amount))),
    unpaidCount: open.length,
    overdueCount: overdue.length,
  };
}

export function receivablesKpi(state: DataState) {
  const current = {
    unpaid: round2(sum(state.invoices.filter(isUnpaid).map((i) => i.amount))),
    overdue: round2(sum(state.invoices.filter((i) => i.status === "Overdue").map((i) => i.amount))),
  };
  const previous = receivablesAsOf(state.invoices, addDays(PREVIOUS_WEEK, 4));
  return { ...current, previousUnpaid: previous.unpaid };
}

export function invoiceTotals(invoices: Invoice[]) {
  return { hours: round1(sum(invoices.map((i) => i.hours))), amount: round2(sum(invoices.map((i) => i.amount))), count: invoices.length };
}

// ---------- Clients ----------
export interface ClientRow {
  client: Client;
  placedStaff: Staff[];
  hoursLatestMonth: number;
  billedLatestMonth: number;
  hoursChange: number | null; // average weekly hours vs previous billing month
}

export function clientRows(state: DataState): ClientRow[] {
  const prevMonth = BILLING_MONTHS[BILLING_MONTHS.length - 2];
  return state.clients.map((client) => {
    const latest = approvedHoursInMonth(state, LATEST_BILLING_MONTH, client.id);
    const previous = approvedHoursInMonth(state, prevMonth, client.id);
    const latestAvg = latest.hours / LATEST_BILLING_MONTH.weeks.length;
    const prevAvg = previous.hours / prevMonth.weeks.length;
    const invoice = state.invoices.find((i) => i.clientId === client.id && billingMonthOf(i)?.key === LATEST_BILLING_MONTH.key);
    return {
      client,
      placedStaff: placedStaff(state.staff).filter((s) => s.clientId === client.id),
      hoursLatestMonth: latest.hours,
      billedLatestMonth: invoice?.amount ?? 0,
      hoursChange: prevAvg ? (latestAvg - prevAvg) / prevAvg : null,
    };
  });
}

export function clientMonthlyHours(state: DataState, clientId: string) {
  return BILLING_MONTHS.map((m) => ({ month: m.shortLabel, hours: approvedHoursInMonth(state, m, clientId).hours }));
}

// ---------- Automations ----------
export function runsForAutomation(runs: AutomationRun[], automationId: string): AutomationRun[] {
  return runs.filter((r) => r.automationId === automationId).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

export function latestRun(runs: AutomationRun[], automationId: string): AutomationRun | undefined {
  return runsForAutomation(runs, automationId)[0];
}

export function automationStats(state: DataState, automationId: string) {
  const automation = state.automations.find((a) => a.id === automationId);
  const runs = runsForAutomation(state.runs, automationId).filter((r) => r.status !== "Running");
  const total = automation?.totalRuns ?? runs.length;
  const success = automation?.successRuns ?? runs.filter((r) => r.status === "Success").length;
  return {
    total,
    successRate: total ? success / total : 0,
    hoursSaved: round1((success * (automation?.minutesSavedPerRun ?? 0)) / 60),
  };
}

export function automationImpact(state: DataState, week: string = CURRENT_WEEK) {
  const start = `${week}T00:00:00Z`;
  const end = `${addDays(week, 7)}T00:00:00Z`;
  const runs = state.runs.filter((r) => r.startedAt >= start && r.startedAt < end && r.status !== "Running");
  const success = runs.filter((r) => r.status === "Success");
  const minutes = sum(success.map((r) => state.automations.find((a) => a.id === r.automationId)?.minutesSavedPerRun ?? 0));
  return {
    runs: runs.length,
    failed: runs.length - success.length,
    successRate: runs.length ? success.length / runs.length : 0,
    hoursSaved: round1(minutes / 60),
  };
}

/** Automations whose most recent finished run failed. */
export function failingAutomations(state: DataState) {
  return state.automations
    .map((a) => ({ automation: a, run: runsForAutomation(state.runs, a.id).find((r) => r.status !== "Running") }))
    .filter((x): x is { automation: Automation; run: AutomationRun } => x.run?.status === "Failed");
}

export function runsPerDay(runs: AutomationRun[], days = 14) {
  const out: { date: string; success: number; failed: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = addDays(TODAY_ISO, -i);
    const dayRuns = runs.filter((r) => r.startedAt.slice(0, 10) === date && r.status !== "Running");
    out.push({ date, success: dayRuns.filter((r) => r.status === "Success").length, failed: dayRuns.filter((r) => r.status === "Failed").length });
  }
  return out;
}

// ---------- Needs attention ----------
export type AttentionItem =
  | { kind: "late-timesheet"; id: string; timesheet: Timesheet; staffName: string; clientName: string; daysLate: number }
  | { kind: "overdue-invoice"; id: string; invoice: Invoice; clientName: string; daysOverdue: number }
  | { kind: "failed-automation"; id: string; automation: Automation; run: AutomationRun }
  | { kind: "at-risk-client"; id: string; client: Client; hoursChange: number | null }
  | { kind: "under-utilised"; id: string; staff: Staff; logged: number; contracted: number };

export function needsAttention(state: DataState): AttentionItem[] {
  const items: AttentionItem[] = [];
  timesheetsForWeek(state.timesheets, CURRENT_WEEK)
    .filter((t) => t.status === "Late")
    .sort((a, b) => daysLate(b) - daysLate(a))
    .forEach((t) =>
      items.push({ kind: "late-timesheet", id: `late-${t.id}`, timesheet: t, staffName: staffName(state, t.staffId), clientName: clientName(state, t.clientId), daysLate: daysLate(t) }),
    );
  state.invoices
    .filter((i) => i.status === "Overdue")
    .forEach((i) => items.push({ kind: "overdue-invoice", id: `inv-${i.id}`, invoice: i, clientName: clientName(state, i.clientId), daysOverdue: daysOverdue(i) }));
  failingAutomations(state).forEach(({ automation, run }) => items.push({ kind: "failed-automation", id: `auto-${automation.id}`, automation, run }));
  const rows = clientRows(state);
  state.clients
    .filter((c) => c.accountHealth === "At risk")
    .forEach((c) => items.push({ kind: "at-risk-client", id: `client-${c.id}`, client: c, hoursChange: rows.find((r) => r.client.id === c.id)?.hoursChange ?? null }));
  underUtilised(state).forEach((u) => items.push({ kind: "under-utilised", id: `util-${u.staff.id}`, staff: u.staff, logged: u.logged, contracted: u.contracted }));
  return items;
}

// ---------- Activity ----------
export function sortedActivity(activity: ActivityItem[]): ActivityItem[] {
  return [...activity].sort((a, b) => b.at.localeCompare(a.at));
}

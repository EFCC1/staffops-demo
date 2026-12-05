import "server-only";
// Loads the manager dashboard's data from the database and shapes it for the existing pages
// (the same shape the old sample files had). Runs on the server with the signed-in manager's
// session, so row level security still applies. Phases 4 to 10 replace each page's reads and
// actions with dedicated queries and server actions.
import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  ActivityItem,
  Automation,
  AutomationRun,
  Client,
  DayHours,
  Invoice,
  Role,
  Staff,
  Timesheet,
} from "@/types";
import type { Database } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/server";
import { CURRENT_WEEK, DAY_KEYS, TODAY_ISO, WORKDAYS_ELAPSED_THIS_WEEK } from "./constants";
import { addDays } from "./dates";
import { clientRows, type DataState } from "./metrics";
import { formatDate } from "./format";

type Db = SupabaseClient<Database>;
const TZ = "Europe/London";
const PAGE = 1000;

/** PostgREST returns at most 1,000 rows per request, so read larger tables page by page. */
async function readAll<T>(fetchPage: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await fetchPage(from, from + PAGE - 1);
    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) return rows;
  }
}

/** "2026-11-30" for a timestamp, as a London calendar date. */
function londonDate(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
}

const num = (v: number | string | null | undefined) => Number(v ?? 0);

export async function loadDashboardData(): Promise<DataState> {
  const db: Db = await createClient();
  const runsFrom = `${addDays(TODAY_ISO, -13)}T00:00:00Z`;

  const [staffRows, clientRowsDb, placements, billing, timesheetRows, entries, invoiceRows, lines, payments, automationRows, runRows] =
    await Promise.all([
      readAll((f, t) => db.from("staff").select("id, full_name, email, job_title, employment_status, start_date, expected_weekly_hours, hourly_pay_rate").order("full_name").range(f, t)),
      readAll((f, t) => db.from("clients").select("id, business_name, city, contact_name, contact_email, status, paused_from, created_at").order("business_name").range(f, t)),
      readAll((f, t) => db.from("placements").select("id, staff_id, client_id, status, start_date").range(f, t)),
      readAll((f, t) => db.from("placement_billing").select("placement_id, billing_type, hourly_bill_rate").range(f, t)),
      readAll((f, t) =>
        db.from("timesheets").select("id, staff_id, client_id, week_start, status, total_hours, submitted_at, approved_at, rejected_at").order("week_start").range(f, t),
      ),
      readAll((f, t) => db.from("timesheet_entries").select("timesheet_id, work_date, hours").order("id").range(f, t)),
      readAll((f, t) =>
        db.from("invoices").select("id, invoice_number, client_id, period_start, period_end, issue_date, due_date, status, subtotal, sent_at").neq("status", "cancelled").order("invoice_number").range(f, t),
      ),
      readAll((f, t) => db.from("invoice_lines").select("invoice_id, hours").order("id").range(f, t)),
      readAll((f, t) => db.from("payments").select("invoice_id, paid_on, created_at").order("created_at").range(f, t)),
      readAll((f, t) => db.from("automations").select("key, name, description, trigger, enabled, minutes_saved_per_success").order("key").range(f, t)),
      readAll((f, t) =>
        db.from("automation_runs").select("id, automation_key, status, started_at, duration_ms, output, error_message").gte("started_at", runsFrom).order("started_at").range(f, t),
      ),
    ]);

  // ---------- Staff ----------
  const livePlacement = new Map<string, (typeof placements)[number]>();
  for (const p of placements) {
    if (p.status === "ended") continue;
    const existing = livePlacement.get(p.staff_id);
    if (!existing || p.start_date > existing.start_date) livePlacement.set(p.staff_id, p);
  }
  const staff: Staff[] = staffRows
    .filter((s) => s.employment_status !== "ended")
    .map((s) => {
      const placement = livePlacement.get(s.id);
      return {
        id: s.id,
        name: s.full_name,
        role: s.job_title as Role,
        clientId: placement?.client_id ?? null,
        startDate: s.start_date,
        contractedHoursPerWeek: num(s.expected_weekly_hours),
        payRatePerHour: num(s.hourly_pay_rate),
        status: !placement ? "Bench" : s.employment_status === "onboarding" ? "Onboarding" : s.employment_status === "on_leave" ? "On leave" : "Active",
        timezone: "Asia/Karachi",
        skills: [],
        email: s.email,
      };
    });

  // ---------- Clients (account health is worked out below, once the hours are known) ----------
  const rateByPlacement = new Map(billing.map((b) => [b.placement_id, b.billing_type === "hourly" ? num(b.hourly_bill_rate) : 0]));
  const clients: Client[] = clientRowsDb.map((c) => {
    const rates = placements.filter((p) => p.client_id === c.id).map((p) => rateByPlacement.get(p.id) ?? 0).filter((r) => r > 0);
    return {
      id: c.id,
      name: c.business_name,
      city: c.city,
      contactName: c.contact_name,
      contactEmail: c.contact_email,
      billRatePerHour: rates[0] ?? 0,
      startDate: londonDate(c.created_at),
      status: c.status === "active" ? "Active" : "Paused",
      accountHealth: "Healthy",
    };
  });

  // ---------- Timesheets ----------
  const hoursBySheet = new Map<string, DayHours>();
  for (const e of entries) {
    const day = (new Date(`${e.work_date}T00:00:00Z`).getUTCDay() + 6) % 7;
    if (day > 4) continue;
    const hours = hoursBySheet.get(e.timesheet_id) ?? { mon: 0, tue: 0, wed: 0, thu: 0, fri: 0 };
    hours[DAY_KEYS[day]] += num(e.hours);
    hoursBySheet.set(e.timesheet_id, hours);
  }
  const timesheets: Timesheet[] = timesheetRows.map((t) => {
    const hours = hoursBySheet.get(t.id) ?? { mon: 0, tue: 0, wed: 0, thu: 0, fri: 0 };
    let status: Timesheet["status"];
    if (t.status === "approved") status = "Approved";
    else if (t.status === "submitted") status = "Submitted";
    else if (t.status === "rejected") status = "Rejected";
    else {
      // A draft is late when a day that has already passed has no hours (or the week is over).
      const missingDay = DAY_KEYS.slice(0, WORKDAYS_ELAPSED_THIS_WEEK).some((k) => hours[k] === 0);
      status = t.week_start < CURRENT_WEEK || (t.week_start === CURRENT_WEEK && missingDay) ? "Late" : "Draft";
    }
    return {
      id: t.id,
      staffId: t.staff_id,
      clientId: t.client_id,
      weekStart: t.week_start,
      hours,
      totalHours: num(t.total_hours),
      status,
      submittedAt: t.submitted_at,
      approvedAt: t.approved_at,
    };
  });

  // ---------- Invoices (amount is before VAT, as the revenue and margin figures need) ----------
  const hoursByInvoice = new Map<string, number>();
  for (const l of lines) hoursByInvoice.set(l.invoice_id, (hoursByInvoice.get(l.invoice_id) ?? 0) + num(l.hours));
  const paidOn = new Map<string, string>();
  for (const p of payments) if (!paidOn.has(p.invoice_id) || p.paid_on > paidOn.get(p.invoice_id)!) paidOn.set(p.invoice_id, p.paid_on);
  const invoices: Invoice[] = invoiceRows.map((i) => ({
    id: i.id,
    invoiceNumber: i.invoice_number,
    clientId: i.client_id,
    periodStart: i.period_start,
    periodEnd: i.period_end,
    hours: Math.round((hoursByInvoice.get(i.id) ?? 0) * 100) / 100,
    amount: num(i.subtotal),
    issuedDate: i.issue_date ?? "",
    dueDate: i.due_date ?? "",
    status: i.status === "paid" ? "Paid" : i.status === "overdue" ? "Overdue" : i.status === "draft" ? "Draft" : "Sent",
    paidDate: i.status === "paid" ? (paidOn.get(i.id) ?? null) : null,
  }));

  // ---------- Automations and runs ----------
  const counts = await Promise.all(
    automationRows.map(async (a) => {
      const [total, success] = await Promise.all([
        db.from("automation_runs").select("id", { count: "exact", head: true }).eq("automation_key", a.key).not("status", "in", "(running,waiting,skipped,canceled)"),
        db.from("automation_runs").select("id", { count: "exact", head: true }).eq("automation_key", a.key).eq("status", "success"),
      ]);
      return { key: a.key, total: total.count ?? 0, success: success.count ?? 0 };
    }),
  );
  const automations: Automation[] = automationRows.map((a) => {
    const c = counts.find((x) => x.key === a.key);
    return {
      id: a.key,
      name: a.name,
      description: a.description,
      trigger: a.trigger === "schedule" ? "Schedule" : a.trigger === "event" ? "Webhook" : "Manual",
      tool: "n8n",
      minutesSavedPerRun: num(a.minutes_saved_per_success),
      enabled: a.enabled,
      totalRuns: c?.total,
      successRuns: c?.success,
    };
  });

  const runs: AutomationRun[] = runRows
    .filter((r) => r.status !== "skipped" && r.status !== "canceled")
    .map((r) => {
      const summary = (r.output as { summary?: string } | null)?.summary;
      return {
        id: r.id,
        automationId: r.automation_key,
        startedAt: r.started_at,
        durationSeconds: r.duration_ms == null ? 0 : Math.max(1, Math.round(r.duration_ms / 1000)),
        status: r.status === "success" ? "Success" : r.status === "running" || r.status === "waiting" ? "Running" : "Failed",
        message: r.error_message ?? summary ?? "",
      };
    });

  const state: DataState = { staff, clients, timesheets, invoices, automations, runs, activity: [] };

  // ---------- Account health: overdue invoice or paused = needs attention; hours down a quarter = at risk ----------
  const hoursChange = new Map(clientRows(state).map((r) => [r.client.id, r.hoursChange]));
  for (const c of state.clients) {
    const change = hoursChange.get(c.id);
    if (change !== null && change !== undefined && change <= -0.25) c.accountHealth = "At risk";
    else if (c.status === "Paused" || invoices.some((i) => i.clientId === c.id && i.status === "Overdue")) c.accountHealth = "Needs attention";
  }

  state.activity = buildActivity(state, clientRowsDb, payments, invoiceRows, runs);
  return state;
}

/** The recent-activity feed, built from what the records say happened. */
function buildActivity(
  state: DataState,
  clientRowsDb: { id: string; business_name: string; status: string; paused_from: string | null }[],
  payments: { invoice_id: string; created_at: string }[],
  invoiceRows: { id: string; invoice_number: string; client_id: string; sent_at: string | null }[],
  runs: AutomationRun[],
): ActivityItem[] {
  const staffName = new Map(state.staff.map((s) => [s.id, s.name]));
  const clientName = new Map(state.clients.map((c) => [c.id, c.name]));
  const items: Omit<ActivityItem, "id">[] = [];
  const recent = `${addDays(TODAY_ISO, -14)}T00:00:00Z`;

  for (const t of state.timesheets) {
    const who = `${staffName.get(t.staffId) ?? "Unknown"}, ${clientName.get(t.clientId) ?? "Unknown"}`;
    if (t.approvedAt && t.approvedAt >= recent) items.push({ at: t.approvedAt, kind: "timesheet", text: `Timesheet approved for ${who}` });
    if (t.submittedAt && t.submittedAt >= recent && t.status !== "Approved") {
      items.push({ at: t.submittedAt, kind: "timesheet", text: `Timesheet submitted by ${who}` });
    }
  }

  const sentByDay = new Map<string, { at: string; count: number }>();
  for (const i of invoiceRows) {
    if (!i.sent_at || i.sent_at < recent) continue;
    const day = londonDate(i.sent_at);
    const entry = sentByDay.get(day) ?? { at: i.sent_at, count: 0 };
    entry.count += 1;
    sentByDay.set(day, entry);
  }
  for (const [day, { at, count }] of sentByDay) {
    items.push({ at, kind: "invoice", text: `${count} ${count === 1 ? "invoice" : "invoices"} sent to clients on ${formatDate(day)}` });
  }

  const invoiceById = new Map(invoiceRows.map((i) => [i.id, i]));
  for (const p of payments) {
    if (p.created_at < recent) continue;
    const invoice = invoiceById.get(p.invoice_id);
    if (invoice) items.push({ at: p.created_at, kind: "invoice", text: `Invoice ${invoice.invoice_number} marked paid, ${clientName.get(invoice.client_id) ?? "Unknown"}` });
  }

  const automationName = new Map(state.automations.map((a) => [a.id, a.name]));
  const reported = new Set<string>();
  for (const r of [...runs].reverse()) {
    if (r.status !== "Failed" || reported.has(r.automationId)) continue;
    reported.add(r.automationId);
    items.push({ at: r.startedAt, kind: "automation", text: `${automationName.get(r.automationId) ?? "Automation"} failed: ${r.message}` });
  }

  for (const s of state.staff) {
    if (s.startDate >= recent.slice(0, 10) && s.clientId) {
      items.push({ at: `${s.startDate}T09:00:00Z`, kind: "staff", text: `${s.name} started with ${clientName.get(s.clientId) ?? "a client"}` });
    }
  }
  for (const c of clientRowsDb) {
    if (c.status === "paused" && c.paused_from && c.paused_from >= recent.slice(0, 10)) {
      items.push({ at: `${c.paused_from}T09:00:00Z`, kind: "client", text: `${c.business_name} paused` });
    }
  }

  return items
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 25)
    .map((a, i) => ({ id: `act-${i + 1}`, ...a }));
}

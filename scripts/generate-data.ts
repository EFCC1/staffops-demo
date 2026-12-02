/**
 * Generates the sample timesheets, invoices, automation runs and activity feed.
 * Uses a seeded random function so the output is identical every time.
 * Run once with:  npx tsx scripts/generate-data.ts
 * The output files in src/data are committed; the app never generates data at runtime.
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { staff } from "../src/data/staff";
import { clients } from "../src/data/clients";
import { automations } from "../src/data/automations";
import type { ActivityItem, AutomationRun, DayHours, Invoice, Timesheet } from "../src/types";
import { addDays, mondayOf, isBefore } from "../src/lib/dates";
import { BILLING_MONTHS, CURRENT_WEEK, TODAY_DATETIME } from "../src/lib/constants";

// ---------- Seeded random (mulberry32) ----------
let seed = 20261204;
function rand(): number {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = <T,>(items: T[]): T => items[Math.floor(rand() * items.length)];
const between = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));
const pad = (n: number, w = 2) => String(n).padStart(w, "0");
const at = (date: string, h: number, m: number) => `${date}T${pad(h)}:${pad(m)}:00Z`;
const round2 = (n: number) => Math.round(n * 100) / 100;

const FIRST_WEEK = "2026-08-31";
const BANK_HOLIDAYS = new Set(["2026-08-31"]);
const DAY_KEYS = ["mon", "tue", "wed", "thu", "fri"] as const;

const weeks: string[] = [];
for (let w = FIRST_WEEK; !isBefore(CURRENT_WEEK, w); w = addDays(w, 7)) weeks.push(w);

// ---------- Timesheets ----------
// Special cases for the current week (w/c 30 Nov). Friday is not yet worked.
const CURRENT_WEEK_PLAN: Record<string, { status: Timesheet["status"]; missingFrom?: number }> = {
  "st-13": { status: "Late", missingFrom: 2 }, // Ayesha Khan: Wed and Thu missing
  "st-08": { status: "Late", missingFrom: 1 }, // Mariam Aslam: Tue, Wed and Thu missing
  "st-02": { status: "Late", missingFrom: 3 }, // Hamza Qureshi: Thu missing
  "st-03": { status: "Draft" },
  "st-11": { status: "Draft" },
  "st-17": { status: "Approved" }, // Zara Javed: on approved leave all week
};

function dayHours(base: number): number {
  const options = base >= 8 ? [7.5, 8, 8, 8, 8, 8.5] : base >= 6 ? [5.5, 6, 6, 6, 6.5] : [3.5, 4, 4, 4, 4.5];
  return pick(options);
}

const timesheets: Timesheet[] = [];
let tsCounter = 1;
for (const person of staff) {
  if (!person.clientId) continue;
  const base = person.contractedHoursPerWeek / 5;
  for (const week of weeks) {
    if (isBefore(week, mondayOf(person.startDate))) continue;
    const isCurrent = week === CURRENT_WEEK;
    const plan = isCurrent ? CURRENT_WEEK_PLAN[person.id] ?? { status: "Submitted" as const } : { status: "Approved" as const };
    const hours: DayHours = { mon: 0, tue: 0, wed: 0, thu: 0, fri: 0 };
    DAY_KEYS.forEach((key, i) => {
      const date = addDays(week, i);
      if (BANK_HOLIDAYS.has(date)) return;
      if (isCurrent && i === 4) return; // Friday not worked yet
      if (isCurrent && plan.missingFrom !== undefined && i >= plan.missingFrom) return;
      if (person.status === "On leave" && isCurrent) return;
      // Faisal Raza: Northgate Logistics cut his work from 9 Nov
      if (person.id === "st-05" && !isBefore(week, "2026-11-09")) {
        hours[key] = pick([4, 4.5, 4.5, 5]);
        return;
      }
      if (rand() < 0.015) return; // occasional day of annual leave
      hours[key] = dayHours(base);
    });
    const totalHours = DAY_KEYS.reduce((sum, k) => sum + hours[k], 0);
    let submittedAt: string | null = null;
    let approvedAt: string | null = null;
    if (!isCurrent) {
      submittedAt = at(addDays(week, 4), between(15, 17), pick([0, 10, 25, 40, 55]));
      approvedAt = at(addDays(week, 7), between(9, 10), pick([5, 15, 30, 45]));
    } else if (plan.status === "Submitted") {
      submittedAt = at("2026-12-03", between(12, 13), pick([5, 20, 35, 50]));
    } else if (plan.status === "Approved") {
      submittedAt = "2026-11-27T12:00:00Z";
      approvedAt = "2026-11-30T09:10:00Z";
    }
    timesheets.push({
      id: `ts-${pad(tsCounter++, 4)}`,
      staffId: person.id,
      clientId: person.clientId,
      weekStart: week,
      hours,
      totalHours,
      status: plan.status,
      submittedAt,
      approvedAt,
    });
  }
}

// ---------- Invoices ----------
const ISSUE: Record<string, { issued: string; paidFrom: string; paidTo: string }> = {
  "2026-09": { issued: "2026-09-29", paidFrom: "2026-10-05", paidTo: "2026-10-13" },
  "2026-10": { issued: "2026-11-03", paidFrom: "2026-11-09", paidTo: "2026-11-17" },
  "2026-11": { issued: "2026-12-01", paidFrom: "2026-12-03", paidTo: "2026-12-03" },
};
const invoices: Invoice[] = [];
let invNumber = 121;
for (const month of BILLING_MONTHS) {
  for (const client of clients) {
    const rows = timesheets.filter((t) => t.clientId === client.id && month.weeks.includes(t.weekStart) && t.status === "Approved");
    const hours = rows.reduce((s, t) => s + t.totalHours, 0);
    if (hours === 0) continue;
    const issue = ISSUE[month.key];
    let status: Invoice["status"] = "Paid";
    let paidDate: string | null = addDays(issue.paidFrom, between(0, Math.max(0, (Date.parse(issue.paidTo) - Date.parse(issue.paidFrom)) / 86400000)));
    if (month.key === "2026-10" && client.id === "cl-02") {
      status = "Overdue";
      paidDate = null;
    }
    if (month.key === "2026-11") {
      if (client.id === "cl-04") {
        paidDate = "2026-12-03";
      } else {
        status = "Sent";
        paidDate = null;
      }
    }
    invoices.push({
      id: `in-${pad(invNumber, 4)}`,
      invoiceNumber: `INV-2026-${pad(invNumber, 4)}`,
      clientId: client.id,
      periodStart: month.weeks[0],
      periodEnd: addDays(month.weeks[month.weeks.length - 1], 4),
      hours,
      amount: round2(hours * client.billRatePerHour),
      issuedDate: issue.issued,
      dueDate: addDays(issue.issued, 14),
      status,
      paidDate,
    });
    invNumber++;
  }
}
const overdueInvoice = invoices.find((i) => i.status === "Overdue")!;

// ---------- Automation runs ----------
const runs: AutomationRun[] = [];
let runCounter = 1;
function addRun(automationId: string, startedAt: string, status: AutomationRun["status"], message: string, minS: number, maxS: number) {
  if (!isBefore(startedAt, TODAY_DATETIME)) return;
  runs.push({ id: `run-${pad(runCounter++, 4)}`, automationId, startedAt, durationSeconds: between(minS, maxS), status, message });
}
const RUN_START = "2026-10-26";
const workdays: string[] = [];
for (let d = RUN_START; isBefore(d, "2026-12-05"); d = addDays(d, 1)) {
  const dow = (new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7;
  if (dow < 5) workdays.push(d);
}
const dow = (d: string) => (new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7;

for (const d of workdays) {
  // au-01 Friday reminder
  if (dow(d) === 4) addRun("au-01", at(d, 15, 0), "Success", `Sent ${between(3, 9)} reminders`, 18, 45);
  // au-02 escalation, 10:00 and 16:00
  for (const hour of [10, 16]) {
    const ts = at(d, hour, 0);
    if (ts === "2026-11-12T10:00:00Z") {
      addRun("au-02", ts, "Failed", "Failed: Google Sheets API timeout after 30s", 30, 31);
    } else if (ts === "2026-12-03T16:00:00Z") {
      addRun("au-02", ts, "Failed", "Failed: Google Sheets API timeout after 30s, will retry at next run", 30, 31);
    } else if (d === "2026-12-02" && hour === 10) {
      addRun("au-02", ts, "Success", "Escalated 1 late timesheet to client leads", 8, 20);
    } else if (d === "2026-12-02" && hour === 16) {
      addRun("au-02", ts, "Success", "Escalated 1 late timesheet to client leads", 8, 20);
    } else if (d === "2026-12-03" && hour === 10) {
      addRun("au-02", ts, "Success", "Escalated 2 late timesheets to client leads", 8, 20);
    } else {
      const n = rand() < 0.75 ? 0 : between(1, 2);
      addRun("au-02", ts, "Success", n === 0 ? "No late timesheets found" : `Escalated ${n} late timesheet${n === 1 ? "" : "s"} to client leads`, 6, 20);
    }
  }
  // au-03 Monday client report
  if (dow(d) === 0) addRun("au-03", at(d, 8, 0), "Success", "Sent 8 client reports", 95, 190);
  // au-06 chaser, 09:30
  const chaseTs = at(d, 9, 30);
  if (chaseTs === "2026-12-03T09:30:00Z") {
    addRun("au-06", chaseTs, "Failed", "Failed: Gmail rate limit, retry scheduled", 4, 6);
  } else if (chaseTs === "2026-11-05T09:30:00Z") {
    addRun("au-06", chaseTs, "Failed", "Failed: Xero connection expired, reconnected by Operations Manager", 3, 5);
  } else if (!isBefore(d, addDays(overdueInvoice.dueDate, 1))) {
    const client = clients.find((c) => c.id === overdueInvoice.clientId)!;
    addRun("au-06", chaseTs, "Success", `Chased ${client.name} for ${overdueInvoice.invoiceNumber}`, 9, 16);
  } else {
    addRun("au-06", chaseTs, "Success", "No overdue invoices", 4, 8);
  }
}
addRun("au-03", "2026-11-16T11:20:00Z", "Success", "Re-sent 1 client report on request", 40, 60);
addRun("au-04", "2026-11-03T08:30:00Z", "Success", "Created 8 draft invoices for Oct 2026", 180, 260);
addRun("au-04", "2026-12-01T08:30:00Z", "Success", "Created 8 draft invoices for Nov 2026", 180, 260);
addRun("au-05", "2026-11-12T14:05:00Z", "Success", "Placement confirmed: created accounts for Usman Tariq", 40, 70);
addRun("au-05", "2026-11-13T09:00:00Z", "Success", "Sent welcome pack to Usman Tariq", 20, 35);
addRun("au-05", "2026-11-16T09:00:00Z", "Success", "Day 1 checklist: 6 of 9 steps done for Usman Tariq", 15, 30);
addRun("au-05", "2026-11-18T09:00:00Z", "Success", "Checklist complete for Usman Tariq", 15, 30);
addRun("au-05", "2026-11-25T15:40:00Z", "Failed", "Failed: Google Workspace licence limit reached", 10, 15);
addRun("au-05", "2026-11-25T16:10:00Z", "Success", "Placement confirmed: created accounts for Sadia Rehman", 40, 70);
addRun("au-05", "2026-11-26T09:00:00Z", "Success", "Sent welcome pack to Sadia Rehman", 20, 35);
addRun("au-05", "2026-11-30T09:00:00Z", "Success", "Day 1 checklist: 5 of 9 steps done for Sadia Rehman", 15, 30);
addRun("au-05", "2026-12-02T09:00:00Z", "Success", "8 of 9 steps done for Sadia Rehman, waiting on Cliniko login", 15, 30);
runs.sort((a, b) => a.startedAt.localeCompare(b.startedAt));
runs.forEach((r, i) => (r.id = `run-${pad(i + 1, 4)}`));

// ---------- Activity feed ----------
const nameOf = (id: string) => staff.find((s) => s.id === id)!.name;
const clientOf = (id: string) => clients.find((c) => c.id === id)!.name;
const activity: Omit<ActivityItem, "id">[] = [];

// Approvals for last week's timesheets (Mon 30 Nov)
timesheets
  .filter((t) => t.weekStart === "2026-11-23")
  .slice(0, 8)
  .forEach((t) => activity.push({ at: t.approvedAt!, kind: "timesheet", text: `Timesheet approved for ${nameOf(t.staffId)}, ${clientOf(t.clientId)}` }));
// Submissions this week
timesheets
  .filter((t) => t.weekStart === CURRENT_WEEK && t.status === "Submitted")
  .slice(0, 6)
  .forEach((t) => activity.push({ at: t.submittedAt!, kind: "timesheet", text: `Timesheet submitted by ${nameOf(t.staffId)}, ${clientOf(t.clientId)}` }));
// Invoices
const novInvoices = invoices.filter((i) => i.issuedDate === "2026-12-01");
activity.push({ at: "2026-12-01T09:05:00Z", kind: "invoice", text: `${novInvoices.length} invoices for Nov 2026 sent to clients` });
const kestrelNov = novInvoices.find((i) => i.clientId === "cl-04")!;
activity.push({ at: "2026-12-03T11:42:00Z", kind: "invoice", text: `Invoice ${kestrelNov.invoiceNumber} marked paid, ${clientOf("cl-04")}` });
activity.push({ at: "2026-11-30T09:30:00Z", kind: "invoice", text: `${overdueInvoice.invoiceNumber} chased, ${clientOf(overdueInvoice.clientId)}` });
// Automations
activity.push({ at: "2026-12-03T09:30:00Z", kind: "automation", text: "Overdue invoice chaser failed: Gmail rate limit" });
activity.push({ at: "2026-12-03T16:00:00Z", kind: "automation", text: "Late timesheet escalation failed: Google Sheets API timeout" });
activity.push({ at: "2026-11-30T08:00:00Z", kind: "automation", text: "Weekly client hours report sent to 8 clients" });
activity.push({ at: "2026-12-01T08:30:00Z", kind: "automation", text: "Invoice generator created 8 draft invoices for Nov 2026" });
// People
activity.push({ at: "2026-11-30T09:00:00Z", kind: "staff", text: "Sadia Rehman started with Steel City Physio" });
activity.push({ at: "2026-11-30T09:10:00Z", kind: "staff", text: "Zara Javed's leave approved, 30 Nov to 11 Dec" });
activity.push({ at: "2026-11-30T09:20:00Z", kind: "client", text: "Ashworth & Pike Builders paused while Zara Javed is on leave" });
activity.push({ at: "2026-12-02T14:15:00Z", kind: "client", text: "Northgate Logistics account marked at risk after hours cut" });

const activityItems: ActivityItem[] = activity
  .sort((a, b) => b.at.localeCompare(a.at))
  .slice(0, 25)
  .map((a, i) => ({ id: `act-${pad(i + 1, 3)}`, ...a }));

// ---------- Write files ----------
function write(file: string, typeName: string, exportName: string, rows: unknown[]) {
  const body = rows.map((r) => `  ${JSON.stringify(r)},`).join("\n");
  const content = `// Generated by scripts/generate-data.ts. Do not edit by hand.\nimport type { ${typeName} } from "@/types";\n\nexport const ${exportName}: ${typeName}[] = [\n${body}\n];\n`;
  writeFileSync(join(__dirname, "..", "src", "data", file), content);
  console.log(`Wrote ${rows.length} rows to src/data/${file}`);
}
write("timesheets.ts", "Timesheet", "timesheets", timesheets);
write("invoices.ts", "Invoice", "invoices", invoices);
write("automationRuns.ts", "AutomationRun", "automationRuns", runs);
write("activity.ts", "ActivityItem", "activity", activityItems);
console.log(`Automations: ${automations.length}`);

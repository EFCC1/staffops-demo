/**
 * Checks that the sample data is consistent. Run with:  npx tsx scripts/check-data.ts
 * Exits with code 1 if any check fails.
 */
import { staff } from "../src/data/staff";
import { clients } from "../src/data/clients";
import { timesheets } from "../src/data/timesheets";
import { invoices } from "../src/data/invoices";
import { automations } from "../src/data/automations";
import { automationRuns } from "../src/data/automationRuns";
import { activity } from "../src/data/activity";
import { BILLING_MONTHS, CURRENT_WEEK, DAY_KEYS, TODAY_DATETIME, TODAY_ISO } from "../src/lib/constants";
import { isOnOrBefore, weekdayIndex } from "../src/lib/dates";
import { daysLate, failingAutomations, needsAttention, underUtilised, type DataState } from "../src/lib/metrics";

let failures = 0;
let passes = 0;
function check(condition: boolean, message: string) {
  if (condition) {
    passes++;
  } else {
    failures++;
    console.error(`FAIL  ${message}`);
  }
}
const close = (a: number, b: number) => Math.abs(a - b) < 0.005;

const staffIds = new Set(staff.map((s) => s.id));
const clientIds = new Set(clients.map((c) => c.id));
const automationIds = new Set(automations.map((a) => a.id));

// 1. Counts from the brief
check(staff.length === 18, "18 staff");
check(clients.length === 8, "8 clients");
const roleCount = (r: string) => staff.filter((s) => s.role === r).length;
check(roleCount("Software Developer") === 5 && roleCount("Bookkeeper") === 4 && roleCount("Accountant") === 3 && roleCount("Virtual Assistant") === 6, "role mix 5/4/3/6");
const statusCount = (s: string) => staff.filter((x) => x.status === s).length;
check(statusCount("Active") === 14 && statusCount("Onboarding") === 2 && statusCount("On leave") === 1 && statusCount("Bench") === 1, "status mix 14/2/1/1");
check(automations.length === 6, "6 automations");

// 2. References exist
for (const s of staff) check(s.clientId === null || clientIds.has(s.clientId), `staff ${s.id} client exists`);
for (const t of timesheets) {
  check(staffIds.has(t.staffId), `timesheet ${t.id} staff exists`);
  check(clientIds.has(t.clientId), `timesheet ${t.id} client exists`);
  check(staff.find((s) => s.id === t.staffId)?.clientId === t.clientId, `timesheet ${t.id} client matches staff placement`);
}
for (const i of invoices) check(clientIds.has(i.clientId), `invoice ${i.id} client exists`);
for (const r of automationRuns) check(automationIds.has(r.automationId), `run ${r.id} automation exists`);

// 3. Weeks start on Monday, totals add up, bill rate above pay rate
for (const t of timesheets) {
  check(weekdayIndex(t.weekStart) === 0, `timesheet ${t.id} week starts Monday`);
  const total = DAY_KEYS.reduce((s, k) => s + t.hours[k], 0);
  check(close(total, t.totalHours), `timesheet ${t.id} total matches days`);
  if (t.weekStart !== CURRENT_WEEK) check(t.status === "Approved", `past timesheet ${t.id} is approved`);
}
for (const s of staff) {
  if (!s.clientId) continue;
  const c = clients.find((x) => x.id === s.clientId)!;
  check(c.billRatePerHour > s.payRatePerHour, `${s.name}: bill rate above pay rate`);
}
for (const m of BILLING_MONTHS) for (const w of m.weeks) check(weekdayIndex(w) === 0, `billing week ${w} starts Monday`);

// 4. Invoices match approved timesheets x bill rate
for (const i of invoices) {
  const month = BILLING_MONTHS.find((m) => m.weeks[0] === i.periodStart);
  check(!!month, `invoice ${i.invoiceNumber} matches a billing month`);
  if (!month) continue;
  const rows = timesheets.filter((t) => t.clientId === i.clientId && month.weeks.includes(t.weekStart) && t.status === "Approved");
  const hours = rows.reduce((s, t) => s + t.totalHours, 0);
  const rate = clients.find((c) => c.id === i.clientId)!.billRatePerHour;
  check(close(hours, i.hours), `invoice ${i.invoiceNumber} hours ${i.hours} = approved ${hours}`);
  check(close(Math.round(hours * rate * 100) / 100, i.amount), `invoice ${i.invoiceNumber} amount = hours x rate`);
  if (i.status === "Overdue") check(!isOnOrBefore(TODAY_ISO, i.dueDate), `invoice ${i.invoiceNumber} overdue is past due`);
  if (i.status === "Sent") check(isOnOrBefore(TODAY_ISO, i.dueDate), `invoice ${i.invoiceNumber} sent is not yet due`);
  if (i.status === "Paid") check(!!i.paidDate, `invoice ${i.invoiceNumber} paid has a paid date`);
}

// 5. No dates after TODAY (due dates are allowed in the future)
const notFuture = (iso: string | null, label: string) => {
  if (iso) check(isOnOrBefore(iso, iso.length === 10 ? TODAY_ISO : TODAY_DATETIME), `${label} (${iso}) is not after TODAY`);
};
staff.forEach((s) => notFuture(s.startDate, `staff ${s.id} start`));
clients.forEach((c) => notFuture(c.startDate, `client ${c.id} start`));
timesheets.forEach((t) => {
  notFuture(t.weekStart, `timesheet ${t.id} week`);
  notFuture(t.submittedAt, `timesheet ${t.id} submitted`);
  notFuture(t.approvedAt, `timesheet ${t.id} approved`);
});
invoices.forEach((i) => {
  notFuture(i.periodEnd, `invoice ${i.id} period end`);
  notFuture(i.issuedDate, `invoice ${i.id} issued`);
  notFuture(i.paidDate, `invoice ${i.id} paid`);
});
automationRuns.forEach((r) => notFuture(r.startedAt, `run ${r.id}`));
activity.forEach((a) => notFuture(a.at, `activity ${a.id}`));

// 6. The picture is believable: a few problems to act on
const state: DataState = { staff, clients, timesheets, invoices, automations, runs: automationRuns, activity };
const late = timesheets.filter((t) => t.weekStart === CURRENT_WEEK && t.status === "Late");
check(late.length >= 2 && late.length <= 4, `2 to 4 late timesheets (found ${late.length})`);
late.forEach((t) => check(daysLate(t) > 0, `late timesheet ${t.id} has missing days`));
check(invoices.filter((i) => i.status === "Overdue").length === 1, "exactly 1 overdue invoice");
const failing = failingAutomations(state).length;
check(failing >= 1 && failing <= 2, `1 to 2 failing automations (found ${failing})`);
check(underUtilised(state).length === 1, `1 under-utilised staff member (found ${underUtilised(state).length})`);
check(activity.length === 25, "25 activity items");

console.log(`\n${passes} checks passed, ${failures} failed.`);
console.log(`Needs attention items: ${needsAttention(state).length}`);
if (failures > 0) process.exit(1);

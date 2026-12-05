/**
 * Checks that the money and hours in the database add up. Run with:  npm run check-data
 * Reads with the secret key (from .env.local). Exits with code 1 if any check fails.
 *
 * Money is compared in whole pence (integers), never as floating-point pounds.
 */
import { scriptAdminClient } from "./lib/admin-client";

const db = scriptAdminClient();
let passes = 0;
let failures = 0;

function check(condition: boolean, message: string) {
  if (condition) passes++;
  else {
    failures++;
    console.error(`FAIL  ${message}`);
  }
}

/** "123.45" or 123.45 -> 12345 pence. */
const pence = (value: number | string | null | undefined) => Math.round(Number(value ?? 0) * 100);
/** Hours to hundredths, as integers. */
const hundredths = pence;

async function readAll<T>(table: string, columns: string): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from(table as never).select(columns).order("id").range(from, from + 999);
    if (error) throw new Error(`${table}: ${error.message}`);
    rows.push(...((data ?? []) as T[]));
    if (!data || data.length < 1000) return rows;
  }
}

interface InvoiceRow { id: string; invoice_number: string; status: string; subtotal: string; vat_rate: string; vat_amount: string; total: string; amount_paid: string }
interface LineRow { id: string; invoice_id: string; line_type: string; hours: string | null; amount: string }
interface PaymentRow { id: string; invoice_id: string; amount: string }
interface ReversalRow { id: string; payment_id: string; amount: string }
interface TimesheetRow { id: string; week_start: string; total_hours: string }
interface EntryRow { id: string; timesheet_id: string; work_date: string; hours: string; invoice_line_id: string | null }

async function main() {
  const [invoices, lines, payments, reversals, timesheets, entries] = await Promise.all([
    readAll<InvoiceRow>("invoices", "id, invoice_number, status, subtotal, vat_rate, vat_amount, total, amount_paid"),
    readAll<LineRow>("invoice_lines", "id, invoice_id, line_type, hours, amount"),
    readAll<PaymentRow>("payments", "id, invoice_id, amount"),
    readAll<ReversalRow>("payment_reversals", "id, payment_id, amount"),
    readAll<TimesheetRow>("timesheets", "id, week_start, total_hours"),
    readAll<EntryRow>("timesheet_entries", "id, timesheet_id, work_date, hours, invoice_line_id"),
  ]);

  // 1. Invoice totals equal the sum of their lines (plus VAT).
  for (const inv of invoices) {
    const linePence = lines.filter((l) => l.invoice_id === inv.id).reduce((sum, l) => sum + pence(l.amount), 0);
    check(linePence === pence(inv.subtotal), `${inv.invoice_number}: subtotal £${inv.subtotal} equals its lines (£${(linePence / 100).toFixed(2)})`);
    const vatPence = Math.round((pence(inv.subtotal) * Number(inv.vat_rate)) / 100);
    check(vatPence === pence(inv.vat_amount), `${inv.invoice_number}: VAT is ${inv.vat_rate}% of the subtotal`);
    check(pence(inv.subtotal) + pence(inv.vat_amount) === pence(inv.total), `${inv.invoice_number}: total = subtotal + VAT`);
  }

  // 2. amount_paid equals payments minus reversals.
  const reversed = new Map(reversals.map((r) => [r.payment_id, pence(r.amount)]));
  for (const inv of invoices) {
    const net = payments
      .filter((p) => p.invoice_id === inv.id)
      .reduce((sum, p) => sum + pence(p.amount) - (reversed.get(p.id) ?? 0), 0);
    check(net === pence(inv.amount_paid), `${inv.invoice_number}: amount paid £${inv.amount_paid} equals payments minus reversals`);
    if (inv.status === "paid") check(net === pence(inv.total), `${inv.invoice_number}: paid invoices are paid in full`);
  }

  // 3. Every entry date is inside its timesheet's week, and totals match the entries.
  const sheetById = new Map(timesheets.map((t) => [t.id, t]));
  const addDays = (date: string, days: number) => {
    const d = new Date(`${date}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
  };
  for (const e of entries) {
    const sheet = sheetById.get(e.timesheet_id);
    check(!!sheet, `entry ${e.id} belongs to a timesheet`);
    if (sheet) check(e.work_date >= sheet.week_start && e.work_date <= addDays(sheet.week_start, 6), `entry ${e.work_date} is in the week of ${sheet.week_start}`);
  }
  for (const t of timesheets) {
    const sum = entries.filter((e) => e.timesheet_id === t.id).reduce((s, e) => s + hundredths(e.hours), 0);
    check(sum === hundredths(t.total_hours), `timesheet ${t.id}: total ${t.total_hours} h equals its entries`);
  }

  // 4. No entry is billed twice: each hours line equals exactly the entries linked to it, and
  //    entries only point at lines on invoices that still count (not cancelled).
  const lineById = new Map(lines.map((l) => [l.id, l]));
  const invoiceById = new Map(invoices.map((i) => [i.id, i]));
  for (const l of lines.filter((x) => x.line_type === "hours")) {
    const linked = entries.filter((e) => e.invoice_line_id === l.id).reduce((s, e) => s + hundredths(e.hours), 0);
    check(linked === hundredths(l.hours), `invoice line ${l.id}: ${l.hours} h equals the entries billed on it`);
  }
  for (const e of entries.filter((x) => x.invoice_line_id)) {
    const line = lineById.get(e.invoice_line_id!);
    check(!!line && invoiceById.get(line.invoice_id)?.status !== "cancelled", `entry ${e.id} is billed on a live invoice`);
  }

  console.log(`\nChecked ${invoices.length} invoices, ${payments.length} payments, ${timesheets.length} timesheets and ${entries.length} entries.`);
  console.log(`${passes} checks passed, ${failures} failed.`);
  if (failures > 0) process.exit(1);
}

main().catch((err) => {
  console.error("Could not run the checks:", err instanceof Error ? err.message : err);
  process.exit(1);
});

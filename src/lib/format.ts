// Every formatter in the app lives here. All output is in UK English and Europe/London time.
import { addDays, toDate } from "./dates";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const TZ = "Europe/London";

const gbp = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });
const gbp0 = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0, minimumFractionDigits: 0 });
const num = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 });
const int = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 });

const londonParts = new Intl.DateTimeFormat("en-GB", {
  timeZone: TZ,
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
  hourCycle: "h23",
});

function partsInLondon(iso: string) {
  const parts = londonParts.formatToParts(toDate(iso));
  const get = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return { year: get("year"), month: get("month"), day: get("day"), hour: get("hour"), minute: get("minute") };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** £1,234.50 */
export function formatCurrency(amount: number): string {
  return gbp.format(amount);
}

/** £1,235 */
export function formatCurrencyWhole(amount: number): string {
  return gbp0.format(amount);
}

/** 04 Dec 2026 */
export function formatDate(iso: string): string {
  const p = iso.length === 10 ? { ...dateOnly(iso) } : partsInLondon(iso);
  return `${pad(p.day)} ${MONTHS[p.month - 1]} ${p.year}`;
}

/** 04 Dec */
export function formatDayMonth(iso: string): string {
  const p = iso.length === 10 ? dateOnly(iso) : partsInLondon(iso);
  return `${pad(p.day)} ${MONTHS[p.month - 1]}`;
}

/** 09:30 (Europe/London) */
export function formatTime(iso: string): string {
  const p = partsInLondon(iso);
  return `${pad(p.hour)}:${pad(p.minute)}`;
}

/** 04 Dec 2026, 09:30 */
export function formatDateTime(iso: string): string {
  return `${formatDate(iso)}, ${formatTime(iso)}`;
}

/** Week commencing 30 Nov 2026 */
export function formatWeekLabel(weekStart: string): string {
  return `Week commencing ${formatDate(weekStart)}`;
}

/** w/c 30 Nov */
export function formatWeekShort(weekStart: string): string {
  return `w/c ${formatDayMonth(weekStart)}`;
}

/** 02 Nov to 27 Nov 2026 */
export function formatPeriod(start: string, end: string): string {
  return `${formatDayMonth(start)} to ${formatDate(end)}`;
}

/** Friday of a week, for "week ending" labels. */
export function weekEnding(weekStart: string): string {
  return addDays(weekStart, 4);
}

/** 612.5 h */
export function formatHours(hours: number): string {
  return `${num.format(hours)} h`;
}

/** 612.5 (no unit) */
export function formatNumber(n: number): string {
  return num.format(n);
}

export function formatInteger(n: number): string {
  return int.format(n);
}

/** 94% */
export function formatPercent(ratio: number): string {
  return `${int.format(Math.round(ratio * 100))}%`;
}

/** 1 day / 3 days */
export function plural(n: number, singular: string, pluralForm = `${singular}s`): string {
  return `${formatInteger(n)} ${n === 1 ? singular : pluralForm}`;
}

/** 2m 14s */
export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s ? `${m}m ${s}s` : `${m}m`;
}

/** "AK" from "Ayesha Khan" */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}

/** Join names as "A, B and C". */
export function listJoin(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function dateOnly(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return { year: y, month: m, day: d, hour: 0, minute: 0 };
}

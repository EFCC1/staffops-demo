// Date helpers that work only with UTC, so the server and the browser always agree.
// Dates are stored as ISO strings: "2026-11-30" (date) or "2026-11-30T10:00:00Z" (date-time).

const DAY_MS = 24 * 60 * 60 * 1000;

export function toDate(iso: string): Date {
  return new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso);
}

export function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  return isoDate(new Date(toDate(iso.slice(0, 10)).getTime() + days * DAY_MS));
}

/** Whole calendar days from a to b (b - a), using the date part only. */
export function daysBetween(a: string, b: string): number {
  return Math.round((toDate(b.slice(0, 10)).getTime() - toDate(a.slice(0, 10)).getTime()) / DAY_MS);
}

/** 0 = Monday ... 6 = Sunday */
export function weekdayIndex(iso: string): number {
  return (toDate(iso.slice(0, 10)).getUTCDay() + 6) % 7;
}

export function mondayOf(iso: string): string {
  return addDays(iso, -weekdayIndex(iso));
}

export function isBefore(a: string, b: string): boolean {
  return toDate(a).getTime() < toDate(b).getTime();
}

export function isOnOrBefore(a: string, b: string): boolean {
  return toDate(a).getTime() <= toDate(b).getTime();
}

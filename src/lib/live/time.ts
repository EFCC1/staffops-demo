// Real-clock date helpers for the live platform. Every calendar day is a "YYYY-MM-DD" string
// interpreted in Europe/London; arithmetic is done in UTC so it never shifts across midnight.

const TZ = "Europe/London";
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const londonFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export interface LondonMoment {
  /** YYYY-MM-DD */
  date: string;
  /** HH:MM */
  time: string;
}

/** The current date and time in London. */
export function londonNow(now: Date = new Date()): LondonMoment {
  const parts = londonFormatter.formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "00";
  return { date: `${get("year")}-${get("month")}-${get("day")}`, time: `${get("hour")}:${get("minute")}` };
}

function toUtc(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

export function addDays(date: string, days: number): string {
  const d = toUtc(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** 1 = Monday … 7 = Sunday */
export function isoWeekday(date: string): number {
  const day = toUtc(date).getUTCDay();
  return day === 0 ? 7 : day;
}

/** The Monday of the week containing this date. */
export function weekStartOf(date: string): string {
  return addDays(date, 1 - isoWeekday(date));
}

/** The timesheet deadline for a week: its day (1 = Monday … 7 = Sunday) and time, in London. */
export function deadlineFor(weekStart: string, deadlineDow: number, deadlineTime: string): LondonMoment {
  return { date: addDays(weekStart, deadlineDow - 1), time: deadlineTime.slice(0, 5) };
}

export function isAfter(now: LondonMoment, moment: LondonMoment): boolean {
  return `${now.date} ${now.time}` > `${moment.date} ${moment.time}`;
}

/** "Fri 04 Dec, 17:00" */
export function formatDeadline(moment: LondonMoment): string {
  const d = toUtc(moment.date);
  return `${WEEKDAYS[isoWeekday(moment.date) - 1]} ${String(d.getUTCDate()).padStart(2, "0")} ${MONTHS[d.getUTCMonth()]}, ${moment.time}`;
}

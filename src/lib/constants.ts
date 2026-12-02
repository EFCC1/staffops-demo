import { addDays, mondayOf } from "./dates";

/** The fixed "now" for the whole demo. Never use new Date() during render. */
export const TODAY = new Date("2026-12-04T09:00:00Z");
export const TODAY_ISO = "2026-12-04";
export const TODAY_DATETIME = "2026-12-04T09:00:00Z";

export const CURRENT_WEEK = mondayOf(TODAY_ISO); // 2026-11-30

/** The six weeks shown in the dashboard, oldest first. */
export const VISIBLE_WEEKS: string[] = [5, 4, 3, 2, 1, 0].map((n) => addDays(CURRENT_WEEK, -7 * n));

export const PREVIOUS_WEEK = addDays(CURRENT_WEEK, -7);

export const DAY_KEYS = ["mon", "tue", "wed", "thu", "fri"] as const;
export type DayKey = (typeof DAY_KEYS)[number];
export const DAY_LABELS: Record<DayKey, string> = { mon: "Mon", tue: "Tue", wed: "Wed", thu: "Thu", fri: "Fri" };

/**
 * Billing months: every week whose Friday falls in the month.
 * Each invoice covers exactly these weeks.
 */
export interface BillingMonth {
  key: string; // "2026-11"
  label: string; // "Nov 2026"
  shortLabel: string; // "Nov"
  weeks: string[]; // Mondays
}

export const BILLING_MONTHS: BillingMonth[] = [
  { key: "2026-09", label: "Sep 2026", shortLabel: "Sep", weeks: ["2026-08-31", "2026-09-07", "2026-09-14", "2026-09-21"] },
  { key: "2026-10", label: "Oct 2026", shortLabel: "Oct", weeks: ["2026-09-28", "2026-10-05", "2026-10-12", "2026-10-19", "2026-10-26"] },
  { key: "2026-11", label: "Nov 2026", shortLabel: "Nov", weeks: ["2026-11-02", "2026-11-09", "2026-11-16", "2026-11-23"] },
];

export const LATEST_BILLING_MONTH = BILLING_MONTHS[BILLING_MONTHS.length - 1];

/** Contracted hours are pro-rated for the week in progress: Mon to Thu have passed. */
export const WORKDAYS_ELAPSED_THIS_WEEK = 4;

export const DEMO_AUTHOR = "Olafusi Tofunmi";

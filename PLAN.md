# StaffOps demo: build plan

A demo internal operations dashboard for a UK remote staffing company. Built by Olafusi Tofunmi for the Winnors AI Automation Specialist role. All data is invented sample data.

## Skills used (project rule)
1. `professional-website-copywriter`: all interface wording, saved in `COPY.md`.
2. `ui-ux-pro-max`: design system (Swiss minimalism, slate neutrals, teal accent, dense dashboard spacing, accessibility checklist).
3. `frontend-design`: the build itself (one bold idea, quiet everything else).

## Design tokens
| Token | Value | Use |
|---|---|---|
| Background | `#F8FAFC` | Page |
| Card | `#FFFFFF` | Cards, tables, sheets |
| Ink | `#0F172A` | Main text |
| Muted ink | `#475569` | Secondary text |
| Border | `#E2E8F0` | Card and table borders |
| Accent (teal) | `#0F766E` | Primary buttons, active nav, main chart series |
| Good | `#15803D` | Approved, Paid, Success, Healthy |
| Warning | `#B45309` | Draft, Needs attention, Onboarding |
| Problem | `#B91C1C` | Late, Overdue, Failed, At risk |
| Neutral | `#64748B` | Bench, Paused, Sent |

- Font: Inter (`next/font/google`), tabular figures for every number.
- Cards: `rounded-xl`, 1px border, soft shadow.
- **The one memorable thing:** the Overview opens with a plain-English status line written from the data ("Week commencing 30 Nov 2026. 3 timesheets are late and 1 invoice is overdue.") before any numbers. Everything else stays quiet.
- Avoid: all-caps labels, arrows on buttons, gradients, decorative motion.

## Folder structure
```
scripts/
  generate-data.ts   seeded generator, run once, writes src/data/*.generated files
  check-data.ts      asserts the data adds up
src/
  types.ts
  data/              staff, clients, automations (hand-written); timesheets, invoices, automationRuns, activity (generated)
  lib/
    constants.ts     TODAY, current week, the 6 visible weeks, billing months
    dates.ts         UTC-only date helpers
    format.ts        every formatter (GBP, dates, times, hours, percent)
    metrics.ts       every KPI, total and chart series
    report.ts        weekly report template
    store.tsx        one React context for all demo state and actions
  components/
    ui/              shadcn components
    shell/           sidebar, top bar, banner, search, week select, user menu
    sheets/          staff and client detail sheets
    shared/          status badge, avatar, KPI card, empty state, chart helpers
    overview/ staff/ timesheets/ clients/ automations/ report/
  app/
    layout.tsx, page.tsx (Overview), staff/, timesheets/, clients/, automations/, report/
    each route has loading.tsx; plus not-found.tsx and icon.svg
```

## Data model
- `TODAY = 2026-12-04T09:00:00Z` (a Friday). Current week = w/c 30 Nov 2026.
- 18 staff, 8 clients (see `src/data`). One client (Ashworth & Pike Builders) is paused while its only VA is on leave.
- **Timesheets:** one per placed staff member per week. Hours are logged daily (Mon to Fri).
- **Invoices:** one per client per billing month. A billing month is every week whose Friday falls in that month (Sep: 31 Aug to 25 Sep, Oct: 28 Sep to 30 Oct, Nov: 2 Nov to 27 Nov). Hours and amounts are summed from the approved timesheets in that period.
- **Automations:** 6 workflows with about 120 runs over the last 6 weeks.
- Planned problems: 3 late timesheets, 1 overdue invoice (Pennine Property Lettings), 2 failed automations (latest run of the escalation and the chaser), 1 under-utilised developer (Northgate Logistics cut back work), 1 client at risk.

## Pages
Overview `/`, Staff `/staff`, Timesheets `/timesheets`, Clients & Billing `/clients`, Automations `/automations`, Weekly Report `/report`. Staff and client details open in side sheets from anywhere (tables, search, Needs attention).

## Decisions and changes from the brief
1. **14 weeks of timesheets are generated, not 6.** Three monthly invoices need about 13 weeks of hours behind them, or the invoice totals could not match the timesheets. Every page still shows only the last 6 weeks.
2. **Billing months use whole weeks** (weeks ending in that month). This means no week is split across two invoices, and November's invoice does not depend on this week's unapproved hours.
3. **"This week" is a week in progress.** TODAY is Friday 09:00, so Monday to Thursday are logged and Friday is not yet due. "Hours vs contracted" compares against contracted hours **to date** (4 of 5 days) so the percentage is fair. A timesheet is Late when one or more past days have no hours; "X days late" counts those days.
4. **Clients tab shows hours and billing for November**, the latest complete billing month, because December has only just started.
5. **Unpaid invoices** = Sent + Overdue.
6. **Added shadcn `switch` and `checkbox`**, needed for the automation on/off switch and bulk timesheet selection.
7. **date-fns removed.** All date maths is done on UTC date strings and all display goes through `Intl` with `timeZone: "Europe/London"`, so the server and the browser always produce identical text (no hydration errors). date-fns works in the computer's local time zone, which would risk exactly the mismatch the brief warns about.
8. **Demo clock:** actions taken in the demo (approve, reminder, run now) are timestamped TODAY plus a few minutes, never the real clock, so they sort correctly in the activity feed.

# StaffOps: remote staffing operations dashboard (demo)

StaffOps is a working demo of an internal operations dashboard for a UK remote staffing company: one that places remote software developers, bookkeepers, accountants and virtual assistants with UK client businesses.

It shows how the routine work of a staffing business can be monitored in one place: placements, hours, timesheets, invoices and the automations that run in the background, plus a weekly report written from the data for the Monday meeting.

Built for the Winnors AI Automation Specialist role. **All people, companies and figures are invented sample data.**

## Pages

| Page | What it shows |
|---|---|
| **Overview** (`/`) | A plain-English status line for the week, four KPIs with week-on-week comparison (active placements, hours vs contracted, timesheets awaiting action, unpaid invoices), hours by role for 6 weeks, revenue vs staff cost with margin for 3 billing months, a "Needs attention" list with one-click actions, automation impact and recent activity. |
| **Staff** (`/staff`) | All 18 staff with role, client, status, hours this week and utilisation. Search, filter by role, status and client, and sort any column. Select a person to open their details, skills, 6-week hours chart and recent timesheets. |
| **Timesheets** (`/timesheets`) | Any of the last 6 weeks. Status counts, daily hours, late rows highlighted with days late, approve one or many, and send reminders. |
| **Clients & Billing** (`/clients`) | Clients with placed staff, hours and billing for the latest month and account health. Invoices with status filter, overdue days, mark as paid and a totals row. Select a client for contacts, team, monthly hours and invoices. |
| **Automations** (`/automations`) | Six workflows (n8n and Claude Code) with on/off switch, last run, success rate and hours saved. Run any workflow now, retry failures, filter the run history and see runs per day. |
| **Weekly Report** (`/report`) | An auto-written summary for the selected week: headline, wins, issues and next steps. Copy as plain text or print. |

Actions (approve, remind, mark paid, run, retry) update the whole dashboard straight away. They are not saved: reload the page, or use **Reset demo data** in the user menu, to start again.

## How the numbers stay consistent

- "Today" is fixed at **Friday 04 Dec 2026, 09:00**, so the demo always shows the same picture.
- Every KPI, chart and total is calculated from the same data files in `src/lib/metrics.ts`. Nothing is typed in by hand.
- Invoice amount = approved hours x client bill rate. Staff cost = hours x staff pay rate. Margin = invoice minus staff cost.
- `scripts/check-data.ts` checks over 2,000 rules: invoices match timesheets to the penny, every reference exists, no date is after today, and every week starts on a Monday.

## Tech

- [Next.js](https://nextjs.org) (App Router, TypeScript)
- [Tailwind CSS](https://tailwindcss.com) v4
- [shadcn/ui](https://ui.shadcn.com) components, with charts built on [Recharts](https://recharts.org)
- [Lucide](https://lucide.dev) icons
- [Supabase](https://supabase.com) for the database, sign-in and file storage (the `live-platform` branch; see `PLAN-LIVE.md`).
- Hosted on Netlify with its Next.js runtime. Settings are in `netlify.toml`; keys go in `.env.local` (see `.env.example`).

## Run it locally

You need [Node.js](https://nodejs.org) 20.9 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

Other commands:

```bash
npm run build                     # production build (what Netlify runs)
npm run create-demo-users         # create the two demo accounts (needs Supabase keys in .env.local)
npm run create-manager -- you@example.com "Your Name"   # create a manager and print a set-password link
npm run lint                      # check the code
npx tsx scripts/check-data.ts     # check the sample data adds up
npx tsx scripts/generate-data.ts  # regenerate the sample data (same output every time)
```

## Project structure

```
scripts/            data generator and data checks
src/app/            one folder per page, each with a loading skeleton
src/components/     page views, shell (sidebar, top bar), detail sheets, shared pieces
src/data/           sample staff, clients, timesheets, invoices, automations, activity
src/lib/            constants, date helpers, formatters, metrics, report template, store
```

---

Built by Olafusi Tofunmi.

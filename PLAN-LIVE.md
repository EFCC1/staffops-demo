# StaffOps live platform: build plan

Turning the static StaffOps demo into a working platform backed by Supabase, on the `live-platform` branch. `main` (the live demo shared with Winnors) is not touched until the final test passes and the merge is approved.

Supabase project: `kljismcvfpjzavyomvcg`. Every database change is a numbered migration in `supabase/migrations/`, applied through the Supabase MCP.

## Phases

| # | Phase | Status |
|---|---|---|
| 1 | Database: enums, tables, triggers, functions, views, policies, grants, storage bucket, types, security advisor, RLS tests | Done, approved |
| 2 | Logins, app shell and hosting | Done, approved |
| 3 | Demo data in the database | Done, awaiting review |
| 4 | Staff, clients and placements | Not started |
| 5 | Timesheets | Not started |
| 6 | Payroll | Not started |
| 7 | Invoices and payments (Stripe test mode) | Not started |
| 8 | Automations and Run History (n8n) | Not started |
| 9 | Weekly report (OpenRouter) | Not started |
| 10 | Overview with live data and the final test | Not started |

Each phase ends with `npm run lint`, `npm run build`, an update to this file, a commit and a push of the branch, then a stop for review.

## Phase 1 log

- Database confirmed empty before starting (no tables, types, functions, buckets, users or migrations). Postgres 17.
- `.gitignore` now allows `.env.example` (the `.env*` rule would have hidden it). `.env.local` stays ignored.
- `.env.example` created with every variable name. `.env.local` created with `JOB_SECRET`, `DEMO_MANAGER_PASSWORD` and `DEMO_EMPLOYEE_PASSWORD` generated; every other value is still empty.

### Migrations (applied through the MCP and saved in `supabase/migrations/`)

| File | What it creates |
|---|---|
| `001_enums` | All 22 enum types from section 2 |
| `002_core_tables` | `set_updated_at()`, settings (with its single row), profiles, staff, clients, placements, placement_billing, and a deferred check that every placement has a billing row |
| `003_timesheet_tables` | timesheets, timesheet_entries, timesheet_events; triggers that copy staff and client from the placement, keep `total_hours` in sync, keep each day inside its week and placement, lock hours while submitted or approved, log a `created` event, and stop history being changed |
| `004_billing_tables` | invoices (number sequence and `next_invoice_number()`), invoice_lines, payments, payment_reversals, stripe_events; `refresh_invoice()` and the `recalculate_invoice()` trigger that work out `amount_paid` and status from payments; overpayment block; payments and reversals are permanent |
| `005_payroll_tables` | payroll_runs, payroll_lines (lock after approval, run total kept in sync), and the foreign keys from timesheet_entries to invoice_lines and payroll_lines |
| `006_notifications_automations_audit` | notifications, automations (seven rows seeded), automation_runs, weekly_reports, audit_log, and `log_audit()` on the ten tables in 3.21 |
| `007_auth_helpers` | `is_manager()`, `my_staff_id()`, `handle_new_user()`, profile role guard, notification helpers, `approved_hours` view, `get_my_placements()` |
| `008_rls_policies_and_grants` | Every policy and grant in section 4 |
| `009_timesheet_functions` | `save_timesheet`, `submit_timesheet`, `approve_timesheet`, `reject_timesheet`, `reopen_timesheet`, `create_placement` |
| `010_billing_payroll_functions` | `generate_invoice`, `record_manual_payment`, `reverse_payment`, `cancel_invoice`, `generate_payroll_run`, `set_payroll_adjustment`, `approve_payroll_run`, `mark_payroll_paid` |
| `011_storage_and_function_grants` | Private `invoices` bucket (PDF only, 5 MB) with a managers-only read policy; execute on every function removed from everyone, then granted to signed-in users only for the functions the app calls |
| `012_stripe_events_policy` | An explicit "server only" policy on stripe_events |

### Checks

- **RLS tests** (`supabase/tests/rls.sql`): 34 of 34 passed. An employee cannot read another employee's timesheets or entries, cannot read `placement_billing`, `clients`, invoices or the audit log, cannot approve their own timesheet, cannot set a status directly, cannot change hours after submitting, and cannot make themselves a manager. A visitor who is not signed in can read nothing and call nothing. The test also confirmed 15 h x £20 = £300.00 + £60.00 VAT = £360.00 on an invoice, 15 h x £10 = £150.00 on payroll, no double billing and no reopening of invoiced hours. The test rolls itself back; the invoice counter was reset afterwards.
- **Security advisor:** the stripe_events notice is fixed. 17 warnings remain, all "signed-in users can execute a SECURITY DEFINER function". They are the functions the spec requires to be security definer and callable (section 4); each checks the caller's role itself. See "Open question" below.
- **Performance advisor:** only "unused index" notes, expected on an empty database.
- **Types:** generated into `src/lib/database.types.ts` (the project keeps all code under `src/`).
- `npm run lint` and `npm run build` pass.

### Decisions made in Phase 1

1. **Invite status.** Supabase creates the login when an invite link is generated, before the person accepts it. `handle_new_user()` therefore links the staff record and sets `invite_status = 'invited'`; a second trigger sets `accepted` when the email is confirmed (the invite link is opened). Users created already confirmed (the demo accounts) are `accepted` at once.
2. **Column-level grants.** Where section 4 limits a role to part of a table, the grant itself is limited: employees can update only `employee_note` on timesheets, only `full_name` on their profile and only `read_at` on notifications; managers can update only `enabled` on automations; nobody can write `invoice_line_id`, `payroll_line_id`, or a timesheet's status directly. State changes go through the functions.
3. **Server callers.** Functions marked "manager" also accept trusted server code using the secret key (no signed-in user), so the scheduled jobs and the seed can use the same functions. `record_manual_payment` and `reverse_payment` need a real signed-in manager, because they must record who did it.
4. **Payroll picks up late hours.** `generate_payroll_run` pays approved hours up to the period end that are not yet on a payroll line, so hours approved after their period are paid in the next run (the same rule as late-approved hours on invoices).
5. **`set_payroll_adjustment(line_id, amount, note)`** added (a function, not a table): payroll lines are read-only to signed-in users, and Phase 6 needs a way to add an adjustment.
6. **`approved_hours` also returns `entry_id`**, so the generators can mark exactly the entries they bill or pay.
7. **Extra safety rules:** a manager cannot approve or reject their own timesheet; a timesheet's placement and week cannot change; entries must fall within the placement's dates; a payment reversal must equal the payment.
8. **Notifications from the database** are queued as an email row (status `queued`) plus an in-app row for people with a login. The email module (Phase 2) and the email-retries job (Phase 8) send the queued emails.
9. **New functions in later phases** must be added to the grants explicitly: functions are not executable by anyone by default in this project.

### Advisor warnings (answered)

The security advisor's 17 "SECURITY DEFINER function executable by signed-in users" warnings clash with section 4, which requires those exact functions to be security definer and executable by `authenticated`. Options: (a) accept them as intended (recommended: each function checks the caller's role and the record's status, and the RLS tests prove it), or (b) move the function bodies into a private schema not exposed by the API, with thin `security invoker` wrappers in `public`. Option (b) clears the warnings but adds a second copy of every function and changes nothing about who can do what.

**Answer:** (a), accepted as intended.

## Phase 2 log

Copy written with `professional-website-copywriter` (COPY.md, "Live platform copy"), design planned with `ui-ux-pro-max`, screens built with `frontend-design`.

### Built
- **Supabase clients:** `src/lib/supabase/server.ts` (publishable key, cookie session), `admin.ts` (secret key, `server-only`), `env.ts`.
- **Proxy** (`src/proxy.ts`, Next 16): refreshes the session on every request; signed out → `/login?next=…`; employee on a manager page → `/me`; manager on `/me` → `/`. Layouts check the role again against `profiles`.
- **Routes:** manager pages moved into the `(manager)` route group (URLs unchanged) behind `requireManager()`; `(auth)` group with `/login`, `/forgot-password`, `/auth/set-password` and the `/auth/confirm` route handler (`verifyOtp`, then `next`; any failure → `/login?error=link`); `/me` employee home behind `requireEmployee()`.
- **Server actions** (`src/app/actions/`): sign in, demo sign in, sign out, request reset, set password, mark notifications read.
- **Email module** (`src/lib/email/`): sends through the Resend API, records every email in `notifications`, sandbox mode redirects to `EMAIL_SANDBOX_TO` with an "Intended for" notice, failures are queued for retry.
- **Shell:** notification bell (unread count, mark all as read), account menu with name, role, email and Sign out, demo banner on every page, new colours (`#F4F5F7` background, `#E6F4F1` active menu).
- **Scripts:** `npm run create-manager -- email "Name"` (prints a one-time set-password link) and `npm run create-demo-users` (run once; both demo accounts exist).
- **Hosting:** static export removed (`next.config.ts`, `netlify.toml`, `scripts/fix-export.mjs` deleted). Netlify now runs the Next.js runtime.
- **Packages added** (approved): `@supabase/supabase-js`, `@supabase/ssr`, `server-only`, `zod`.

### Migrations
| # | File | What it does |
|---|------|--------------|
| 013 | `013_password_reset_notification_type.sql` | Adds `password_reset` to `notification_type`, so reset emails are recorded like every other email. |

### Checks
- `npm run lint`, `tsc --noEmit` and `npm run build`: no errors.
- In the browser: empty sign-in shows both field errors; manager demo opens the Overview; Sign out returns to `/login` with "You have signed out."; employee demo opens `/me`; employee opening `/timesheets` is sent back to `/me`; a bad confirm link lands on `/login` with the expired-link notice; `/auth/set-password` without a session shows "This link has expired".

### Decisions made in Phase 2
1. **Migration 013** (small deviation): the spec's enum had no type for password-reset emails.
2. **Code lives under `src/`** (`src/lib/...`, `src/proxy.ts`) because the project already keeps its code there.
3. **Scripts build their own admin client** (`scripts/lib/admin-client.ts`): `server-only` modules cannot load outside Next.js.
4. **Invites set the role afterwards:** `generateLink` cannot set `app_metadata`, so `create-manager` calls `updateUserById` and updates `profiles.role` with the secret key.
5. **No secret links in notification bodies:** managers can read every notification, so reset emails store "Password reset link sent to …" instead of the email text.
6. **Missing keys never crash a page:** without Supabase keys nobody counts as signed in.
7. **Demo employee shows "not linked"** until Phase 3 seeds a staff record with `demo.employee@staffops.demo`.

### Still to do by hand
See the Phase 2 summary in chat: Supabase URL settings, email link expiry, Netlify branch deploy and its environment variables, and running `create-manager` for the owner account.

## Phase 3 log

### Built
- **`supabase/seed.sql`** (run once through the MCP on 05 Dec 2026, after `create-demo-users`): 18 staff, 8 clients, 17 placements with billing, 213 timesheets over 14 weeks (31 Aug to 30 Nov 2026) with 1,010 daily entries, 24 invoices (INV-2026-0121 to 0144) with 16 payments, and 5,819 automation runs (26 Oct to 04 Dec). It runs as one block, refuses to run on a database that already has staff or clients, and uses seeded random numbers so it gives the same data every time.
- **Created through the app's own functions:** `create_placement`, `save_timesheet`, `submit_timesheet`, `approve_timesheet`, `reject_timesheet`, `generate_invoice`, `refresh_invoice` and `record_manual_payment` (approvals and payments as the demo manager). Timestamps were then moved back to when each step "happened".
- **The picture on 04 Dec:** 196 approved timesheets, 11 submitted this week, 3 late (Ayesha Khan, Mariam Aslam, Hamza Qureshi), 2 drafts, 1 returned (Ayesha's week of 23 Nov, Wednesday typed as 12 hours). Pennine's October invoice is overdue; November invoices are sent and only Kestrel Digital has paid. Northgate Logistics is at risk after cutting Faisal Raza's hours. The latest "Overdue invoices" and "n8n run check" runs failed.
- **Pages read the database:** `src/lib/dashboard-data.ts` loads everything in the manager layout (with the manager's session, so RLS applies) and shapes it for the existing pages. `src/data/` and `scripts/generate-data.ts` are deleted; nothing imports them.
- **`npm run check-data`** now checks the database: invoice subtotal equals its lines, VAT and total add up, amount paid equals payments minus reversals, every entry date is inside its timesheet week, timesheet totals equal their entries, and every billed hours line equals exactly the entries linked to it (so no entry is billed twice). Result: 3,338 checks passed, 0 failed. Money is compared in whole pence.

### Checks
- `npm run lint`, `tsc --noEmit`, `npm run build`: no errors.
- In the browser: the manager Overview shows 3 late, 1 overdue, 2 failing automations, Northgate at risk and Faisal under-utilised; Staff, Timesheets, Clients & Billing, Automations and Weekly Report all load from the database. The employee demo (Ayesha Khan) sees the returned timesheet, this week's overdue draft and her history.

### Decisions made in Phase 3
1. **The demo employee is Ayesha Khan.** Her staff record uses `demo.employee@staffops.demo` and is linked to the demo login, so the employee demo shows a returned timesheet and a late one.
2. **Seeded emails were removed.** The functions queue real notifications (to the invented staff addresses and to every manager, including you). They describe past events, so the seed deletes everything it queued. No seeded email will ever be sent.
3. **Two history guards were paused inside the seed only** (`timesheet_events_no_change`, `payments_no_change`) to move timestamps back, and switched on again at the end of the same block. Confirmed on afterwards.
4. **"Sending" an invoice in the seed** sets its status, issue, due and sent dates directly, because the send step (PDF and email) is Phase 7.
5. **No skills column.** The spec does not list one, so skills are no longer shown in the staff panel.
6. **The pages keep their fixed demo clock (04 Dec 2026, 09:00)** and the seed is dated to match. Phase 10 moves the Overview to the real date.
7. **Invoice "amount" on the existing pages is before VAT**, as the revenue and margin figures were. The database also stores VAT and the total; Phase 7 shows both.
8. **Automation runs:** the seven automations from section 7 replace the old six. Email retries (every 30 minutes) and n8n run check (every 15 minutes) produce most of the 5,819 runs. The pages load the last 14 days of runs, with all-time totals counted in the database. Weekly-report runs start in Phase 9 and payroll runs in Phase 6, so the seed has none that claim to have made a report or payroll.
9. **Buttons on the existing pages still change only what is on screen** (approve, remind, mark paid, run now, reset). Phases 4 to 8 replace each with a real server action.

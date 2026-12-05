# StaffOps interface copy

Written with the `professional-website-copywriter` skill, adapted for an internal tool.

**Reader:** the owner or operations lead of a UK remote staffing company, checking the business between meetings.
**Their questions:** Is anything wrong this week? Who do I need to chase? Are we making money? Is the automation doing its job?
**Voice:** plain UK English, sentence case, short sentences, active verbs. Numbers before adjectives. No slogans, no filler, no "seamless", no exclamation marks. Errors say what happened and what to do. Buttons say exactly what happens, and the toast repeats the same verb.

## Brand
- App name: StaffOps
- Under the logo: Demo for Winnors
- Banner: Demo built by Olafusi Tofunmi for the Winnors AI Automation Specialist role. All data is sample data.
- Banner button: Dismiss
- User: Operations Manager (OM)
- User menu: Reset demo data, which shows the toast "Demo data reset"

## Navigation and page titles (title, then meta description)
- Overview: "What needs your attention this week, and how the business is doing."
- Staff: "Every remote staff member, their client, hours and utilisation."
- Timesheets: "Review, approve and chase this week's timesheets."
- Clients & Billing: "Client accounts, placed staff and monthly invoices."
- Automations: "The workflows that run the routine work, and how they are performing."
- Weekly Report: "A written summary of the week, ready for the Monday meeting."
- Browser title pattern: "Timesheets | StaffOps Demo"

## Overview
- Status line (written from data): "Week commencing 30 Nov 2026. 3 timesheets are late, 1 invoice is overdue and 2 automations failed on their last run." When everything is clear: "Week commencing 30 Nov 2026. Nothing needs your attention."
- KPI labels:
  - Active placements (sub-text: "{n} onboarding")
  - Hours logged this week (sub-text: "of {n} contracted to date")
  - Timesheets awaiting action (sub-text: "{n} late")
  - Unpaid invoices (sub-text: "{amount} overdue")
- Comparison text: "{n} vs last week" with an up or down arrow.
- Chart titles: "Hours logged by role" ("Last 6 weeks. This week is to date."), "Revenue and staff cost" ("Last 3 billing months, with margin").
- Needs attention: title "Needs attention", empty state "Nothing needs your attention. Late timesheets, overdue invoices and failed automations will appear here."
  - Late timesheet: "{name}'s timesheet is {n} days late" with "{client}". Button: Send reminder
  - Overdue invoice: "{invoice} is {n} days overdue" with "{client}, {amount}". Button: Mark as paid
  - Failed automation: "{workflow} failed" with "{message}". Button: Retry
  - At-risk client: "{client} is at risk" with "Hours down {n}% on last month". Button: View client
  - Under-utilised: "{name} is under-utilised" with "{logged} of {contracted} hours to date". Button: View staff
- Automation impact: "Runs this week", "Success rate", "Hours saved this week"
- Recent activity: "Recent activity", button "View all", dialog title "All activity"

## Staff
- Search placeholder: "Search by name"
- Filters: "All roles", "All statuses", "All clients"
- Columns: Name, Role, Client, Status, Hours this week, Utilisation, Start date
- Bench client cell: "On the bench"
- Empty state: "No staff match these filters" with the button "Clear filters"
- Sheet sections: Details, Skills, Hours (last 6 weeks), Recent timesheets

## Timesheets
- Note: "Hours are logged daily. Friday's hours are due by 18:00 today."
- Chips: Approved, Submitted, Late, Draft
- Columns: Staff, Client, Mon, Tue, Wed, Thu, Fri, Total, Status, Submitted
- Late text: "{n} days late" ("1 day late")
- Row actions: Approve / Send reminder / Reminder sent
- Bulk: "Approve selected ({n})"
- Toasts: "Timesheet approved for {name}", "{n} timesheets approved", "Reminder sent to {name}"
- Empty state: "No timesheets match these filters" with "Clear filters"

## Clients & Billing
- Tabs: Clients, Invoices
- Client columns: Client, City, Placed staff, Hours in Nov, Billed for Nov, Account health
- Invoice columns: Invoice, Client, Period, Hours, Amount, Issued, Due, Status
- Overdue text: "{n} days overdue"
- Action: "Mark as paid" which shows the toast "{invoice} marked as paid"
- Totals row: "Total ({n} invoices)"
- Empty state: "No invoices match this filter" with "Clear filter"

## Automations
- Card labels: Trigger, Tool, Last run, Success rate, Hours saved to date
- Switch label: "On" / "Off" (toast "{workflow} turned on" / "turned off")
- Button: Run now, then "Running…". Toast: "{workflow} ran successfully"
- History: "Run history", filters "All workflows", "All statuses"; failed rows have the button "Retry", which shows the toast "{workflow} ran successfully on retry"
- Chart: "Runs per day" ("Last 14 days")
- Empty state: "No runs match these filters" with "Clear filters"

## Weekly report (template)
- Headline: "This week the team logged {hours} hours across {clients} clients, {pct}% of contracted hours to date."
- Wins: "{n} of {total} timesheets are in and up to date." / "{n} invoices paid, worth {amount}." / "Automations ran {n} times and saved about {h} hours of admin."
- Issues: "Late timesheets: {names}." / "Overdue: {client}, {invoice}, {amount}." / "Failed automations: {names}."
- Next week: "Chase {client} for {invoice}, {amount} overdue." / "Get timesheets in from {names} by Monday 12:00." / "Fix and re-run {workflow}." / "Review hours with {client} after a {n}% drop."
- Buttons: "Copy report" (toast "Report copied"), "Print"

## Not found
- "This page does not exist" / "The link may be out of date. Everything in the demo is reachable from the sidebar." Button: "Go to Overview"

---

# Live platform copy (Phase 2: sign-in, employee home, notifications)

Written with the `professional-website-copywriter` skill. The reader, voice and rules above still apply. Research basis: the audience and voice work recorded at the top of this file; these screens make no marketing claims, so no new market research was needed.

**New reader: the employee** (a remote developer, bookkeeper, accountant or virtual assistant). Their questions: What do I need to fill in? By when? Was my last timesheet approved, or do I need to fix something?
**Rules for this section:** say what happens and what to do next; error messages name the field and the fix; never reveal whether an email address has an account; times are UK time, written "Fri 04 Dec, 17:00".

## Sign in (`/login`, title "Sign in")
- Heading: "Sign in to StaffOps"
- Sub-text: "Use the email address you were invited with."
- Labels: "Email", "Password". Link: "Forgot password?"
- Button: "Sign in" (pending: "Signing in…")
- Errors:
  - "Enter your email address."
  - "Enter an email address in the format name@company.co.uk."
  - "Enter your password."
  - "That email and password do not match. Check them and try again, or reset your password."
  - "Too many attempts. Wait a few minutes, then try again."
  - "Open the invite link in your email to finish setting up your account." (account not confirmed yet)
  - "Something went wrong on our side. Try again in a minute."
- Notices at the top of the form:
  - Signed out: "You have signed out."
  - Expired or used link: "That link has expired or has already been used. Reset your password below, or ask your manager to send a new invite."
- Demo panel heading: "Viewing the demo"
- Demo panel text: "Sign in to a demo account with sample data. Nothing you do affects a real business."
- Buttons and their helper lines:
  - "View demo as manager": "Approve timesheets, send invoices and run payroll."
  - "View demo as employee": "Fill in and submit a weekly timesheet."
- Demo not ready: "The demo accounts are not set up yet. Sign in with your own account."

## Reset password (`/forgot-password`, title "Reset your password")
- Heading: "Reset your password"
- Sub-text: "Enter the email address you sign in with. We will email you a link to choose a new password."
- Button: "Send reset link" (pending: "Sending…")
- Confirmation heading: "Check your email"
- Confirmation text: "If {email} has a StaffOps account, a reset link is on its way. The link works once and expires in 24 hours."
- Link: "Back to sign in"

## Choose a password (`/auth/set-password`, title "Choose a password")
- Heading: "Choose a password"
- Sub-text: "You are signed in as {email}. Choose the password you will use from now on."
- Labels: "New password" (hint: "At least 10 characters."), "Confirm password"
- Button: "Save password" (pending: "Saving…")
- Errors:
  - "Use at least 10 characters."
  - "The two passwords do not match."
  - "Choose a password you have not used for this account before."
  - "Choose a stronger password: a longer mix of words works well."
  - "Something went wrong on our side. Try again in a minute."
- Without a valid link: heading "This link has expired", text "Open the link in your email again, or request a new one.", button "Request a new link"

## Employee home (`/me`, title "My work")
- Greeting: "Hello, {first name}"
- Status line (written from the data, the employee's equivalent of the Overview status line):
  - Something due: "Week commencing {date}. Your timesheet is due by {Fri 04 Dec, 17:00}." (plural: "{n} timesheets are due by …")
  - Something returned: "{n} timesheet was returned to you. Fix it and submit it again." (plural: "{n} timesheets were returned …")
  - All in: "Week commencing {date}. Your timesheets for this week are submitted."
  - On leave: "You are on leave, so no timesheet is due this week."
- Section "This week" (sub-text: "One timesheet for each client you work with. Due {Fri 04 Dec, 17:00}.")
  - Card: "{client}", "{role}, {city}", status, "{n} hours logged" ("No hours logged yet")
  - Status labels: "Not started", "Draft", "Submitted", "Approved", "Rejected"
  - Rejected detail: "Reason: {reason}"
  - Past the deadline and not submitted: "Due {Fri 04 Dec, 17:00}: overdue"
- Section "History" (sub-text: "Your timesheets from earlier weeks.")
  - Columns: Week, Client, Hours, Status, Submitted
  - Empty: "No past timesheets yet. Each week's timesheet will appear here once the week is over."
- Section "Notifications"
  - Empty: "No notifications yet. Approvals, returned timesheets and reminders will appear here."
- Not linked: heading "Your account is not linked to a staff record", text "Ask your manager to check that your staff record uses {email}."
- No placements: heading "You are not placed with a client yet", text "When your manager places you with a client, your timesheet for that client will appear here."

## Notification bell (top bar, every signed-in page)
- Button label for screen readers: "Notifications, {n} unread" / "Notifications"
- Panel heading: "Notifications"; action "Mark all as read" (toast: "All notifications marked as read")
- Empty: "Nothing new. Approvals, reminders and alerts will appear here."
- Time format: "04 Dec, 09:12"

## User menu
- Shows full name, role ("Manager" or "Employee") and email
- Item: "Sign out"
- Manager only, until Phase 3 replaces the sample data: "Reset demo data" (unchanged)

## Emails (sent through the email module)
- Password reset
  - Subject: "Reset your StaffOps password"
  - Body: "We received a request to reset the password for {email}. Choose a new password with the button below. The link works once and expires in 24 hours."
  - Button: "Choose a new password"
  - Footer: "If you did not ask for this, ignore this email. Your password stays the same."
- Invite
  - Subject: "{company} has invited you to StaffOps"
  - Body: "Hello {first name}. {company} uses StaffOps to record your hours and approve your timesheets. Choose a password to sign in. The link works once and expires in 24 hours."
  - Button: "Choose your password"
  - Footer: "If you were not expecting this invite, ignore this email."
- Sandbox notice at the top of every email in sandbox mode: "Intended for: {real recipient}. This copy was sent to the test inbox because StaffOps is in sandbox mode."

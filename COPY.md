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

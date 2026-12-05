export type Role = "Software Developer" | "Bookkeeper" | "Accountant" | "Virtual Assistant";
export type StaffStatus = "Active" | "Onboarding" | "On leave" | "Bench";

export interface Staff {
  id: string;
  name: string;
  role: Role;
  clientId: string | null;
  startDate: string; // ISO date
  contractedHoursPerWeek: number;
  payRatePerHour: number; // GBP
  status: StaffStatus;
  timezone: "Asia/Karachi";
  skills: string[];
  email: string;
}

export type ClientStatus = "Active" | "Paused";
export type AccountHealth = "Healthy" | "Needs attention" | "At risk";

export interface Client {
  id: string;
  name: string;
  city: string;
  contactName: string;
  contactEmail: string;
  billRatePerHour: number; // GBP
  startDate: string;
  status: ClientStatus;
  accountHealth: AccountHealth;
}

export type TimesheetStatus = "Approved" | "Submitted" | "Late" | "Draft" | "Rejected";

export interface DayHours {
  mon: number;
  tue: number;
  wed: number;
  thu: number;
  fri: number;
}

export interface Timesheet {
  id: string;
  staffId: string;
  clientId: string;
  weekStart: string; // Monday, ISO date
  hours: DayHours;
  totalHours: number;
  status: TimesheetStatus;
  submittedAt: string | null; // ISO date-time
  approvedAt: string | null;
}

export type InvoiceStatus = "Paid" | "Sent" | "Overdue" | "Draft";

export interface Invoice {
  id: string;
  invoiceNumber: string;
  clientId: string;
  periodStart: string;
  periodEnd: string;
  hours: number;
  amount: number;
  issuedDate: string;
  dueDate: string;
  status: InvoiceStatus;
  paidDate: string | null;
}

export type AutomationTrigger = "Schedule" | "Webhook" | "Manual";
export type AutomationTool = "n8n" | "Claude Code";

export interface Automation {
  id: string;
  name: string;
  description: string;
  trigger: AutomationTrigger;
  tool: AutomationTool;
  minutesSavedPerRun: number;
  enabled: boolean;
  /** All-time finished and successful run counts (only the last 14 days of runs are loaded). */
  totalRuns?: number;
  successRuns?: number;
}

export type RunStatus = "Success" | "Failed" | "Running";

export interface AutomationRun {
  id: string;
  automationId: string;
  startedAt: string;
  durationSeconds: number;
  status: RunStatus;
  message: string;
}

export type ActivityKind = "timesheet" | "invoice" | "automation" | "staff" | "client";

export interface ActivityItem {
  id: string;
  at: string;
  kind: ActivityKind;
  text: string;
}

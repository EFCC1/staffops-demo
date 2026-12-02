"use client";

import { createContext, useContext, useMemo, useReducer, useRef, type ReactNode } from "react";
import { toast } from "sonner";
import type { ActivityItem, AutomationRun } from "@/types";
import { staff as seedStaff } from "@/data/staff";
import { clients as seedClients } from "@/data/clients";
import { timesheets as seedTimesheets } from "@/data/timesheets";
import { invoices as seedInvoices } from "@/data/invoices";
import { automations as seedAutomations } from "@/data/automations";
import { automationRuns as seedRuns } from "@/data/automationRuns";
import { activity as seedActivity } from "@/data/activity";
import { CURRENT_WEEK, TODAY } from "./constants";
import { clientName, staffName, type DataState } from "./metrics";
import { plural } from "./format";

interface UiState {
  /** Minutes the demo clock has moved on from TODAY, one per action. */
  clock: number;
  remindedTimesheetIds: string[];
  selectedWeek: string;
  openStaffId: string | null;
  openClientId: string | null;
}

type State = DataState & UiState;

function initialState(): State {
  return {
    staff: seedStaff,
    clients: seedClients,
    timesheets: seedTimesheets,
    invoices: seedInvoices,
    automations: seedAutomations,
    runs: seedRuns,
    activity: seedActivity,
    clock: 0,
    remindedTimesheetIds: [],
    selectedWeek: CURRENT_WEEK,
    openStaffId: null,
    openClientId: null,
  };
}

type Action =
  | { type: "approve"; ids: string[] }
  | { type: "remind"; id: string }
  | { type: "markPaid"; id: string }
  | { type: "toggleAutomation"; id: string }
  | { type: "startRun"; runId: string; automationId: string; message: string }
  | { type: "finishRun"; runId: string; message: string }
  | { type: "selectWeek"; week: string }
  | { type: "openStaff"; id: string | null }
  | { type: "openClient"; id: string | null }
  | { type: "reset" };

/** Demo time: TODAY plus a minute per action. Never the real clock. */
function demoNow(clock: number): string {
  return new Date(TODAY.getTime() + clock * 60_000).toISOString().replace(".000Z", "Z");
}

function withActivity(state: State, kind: ActivityItem["kind"], text: string): Pick<State, "activity" | "clock"> {
  const clock = state.clock + 1;
  return { clock, activity: [{ id: `act-demo-${clock}`, at: demoNow(clock), kind, text }, ...state.activity] };
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "approve": {
      const ids = new Set(action.ids);
      const now = demoNow(state.clock + 1);
      const approved = state.timesheets.filter((t) => ids.has(t.id) && t.status === "Submitted");
      if (approved.length === 0) return state;
      let next: State = {
        ...state,
        timesheets: state.timesheets.map((t) => (ids.has(t.id) && t.status === "Submitted" ? { ...t, status: "Approved", approvedAt: now } : t)),
      };
      for (const t of approved) {
        next = { ...next, ...withActivity(next, "timesheet", `Timesheet approved for ${staffName(state, t.staffId)}, ${clientName(state, t.clientId)}`) };
      }
      return next;
    }
    case "remind": {
      const t = state.timesheets.find((x) => x.id === action.id);
      if (!t || state.remindedTimesheetIds.includes(action.id)) return state;
      return {
        ...state,
        remindedTimesheetIds: [...state.remindedTimesheetIds, action.id],
        ...withActivity(state, "timesheet", `Reminder sent to ${staffName(state, t.staffId)} for missing hours`),
      };
    }
    case "markPaid": {
      const invoice = state.invoices.find((i) => i.id === action.id);
      if (!invoice || invoice.status === "Paid") return state;
      const today = demoNow(state.clock + 1).slice(0, 10);
      return {
        ...state,
        invoices: state.invoices.map((i) => (i.id === action.id ? { ...i, status: "Paid", paidDate: today } : i)),
        ...withActivity(state, "invoice", `Invoice ${invoice.invoiceNumber} marked paid, ${clientName(state, invoice.clientId)}`),
      };
    }
    case "toggleAutomation": {
      const automation = state.automations.find((a) => a.id === action.id);
      if (!automation) return state;
      return {
        ...state,
        automations: state.automations.map((a) => (a.id === action.id ? { ...a, enabled: !a.enabled } : a)),
        ...withActivity(state, "automation", `${automation.name} turned ${automation.enabled ? "off" : "on"}`),
      };
    }
    case "startRun": {
      const clock = state.clock + 1;
      const run: AutomationRun = {
        id: action.runId,
        automationId: action.automationId,
        startedAt: demoNow(clock),
        durationSeconds: 0,
        status: "Running",
        message: action.message,
      };
      return { ...state, clock, runs: [...state.runs, run] };
    }
    case "finishRun": {
      const run = state.runs.find((r) => r.id === action.runId);
      if (!run || run.status !== "Running") return state;
      const automation = state.automations.find((a) => a.id === run.automationId);
      return {
        ...state,
        runs: state.runs.map((r) => (r.id === action.runId ? { ...r, status: "Success", durationSeconds: 2, message: action.message } : r)),
        ...withActivity(state, "automation", `${automation?.name ?? "Automation"} ran successfully`),
      };
    }
    case "selectWeek":
      return { ...state, selectedWeek: action.week };
    case "openStaff":
      return { ...state, openStaffId: action.id, openClientId: null };
    case "openClient":
      return { ...state, openClientId: action.id, openStaffId: null };
    case "reset":
      return initialState();
  }
}

/** What a successful manual run reports, per workflow. */
const RUN_MESSAGES: Record<string, string> = {
  "au-01": "Sent reminders for missing hours",
  "au-02": "Checked this week's timesheets and escalated late ones",
  "au-03": "Sent 8 client reports",
  "au-04": "Invoice drafts are up to date",
  "au-05": "Onboarding checklists are up to date",
  "au-06": "Sent reminders for overdue invoices",
};

interface StoreValue {
  state: State;
  approveTimesheets: (ids: string[]) => void;
  sendReminder: (timesheetId: string) => void;
  markInvoicePaid: (invoiceId: string) => void;
  toggleAutomation: (automationId: string) => void;
  runAutomation: (automationId: string, options?: { retry?: boolean }) => void;
  selectWeek: (week: string) => void;
  openStaff: (id: string | null) => void;
  openClient: (id: string | null) => void;
  resetDemo: () => void;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  const runCounter = useRef(0);

  const value = useMemo<StoreValue>(() => {
    const approveTimesheets = (ids: string[]) => {
      const approvable = state.timesheets.filter((t) => ids.includes(t.id) && t.status === "Submitted");
      if (approvable.length === 0) return;
      dispatch({ type: "approve", ids: approvable.map((t) => t.id) });
      toast.success(
        approvable.length === 1 ? `Timesheet approved for ${staffName(state, approvable[0].staffId)}` : `${plural(approvable.length, "timesheet")} approved`,
      );
    };

    const sendReminder = (timesheetId: string) => {
      const t = state.timesheets.find((x) => x.id === timesheetId);
      if (!t) return;
      dispatch({ type: "remind", id: timesheetId });
      toast.success(`Reminder sent to ${staffName(state, t.staffId)}`);
    };

    const markInvoicePaid = (invoiceId: string) => {
      const invoice = state.invoices.find((i) => i.id === invoiceId);
      if (!invoice) return;
      dispatch({ type: "markPaid", id: invoiceId });
      toast.success(`${invoice.invoiceNumber} marked as paid`);
    };

    const toggleAutomation = (automationId: string) => {
      const automation = state.automations.find((a) => a.id === automationId);
      if (!automation) return;
      dispatch({ type: "toggleAutomation", id: automationId });
      toast(`${automation.name} turned ${automation.enabled ? "off" : "on"}`);
    };

    const runAutomation = (automationId: string, options?: { retry?: boolean }) => {
      const automation = state.automations.find((a) => a.id === automationId);
      if (!automation) return;
      runCounter.current += 1;
      const runId = `run-demo-${runCounter.current}`;
      dispatch({ type: "startRun", runId, automationId, message: "Running" });
      // Runs inside an event handler, never during render.
      window.setTimeout(() => {
        dispatch({ type: "finishRun", runId, message: RUN_MESSAGES[automationId] ?? "Finished" });
        toast.success(options?.retry ? `${automation.name} ran successfully on retry` : `${automation.name} ran successfully`);
      }, 2000);
    };

    return {
      state,
      approveTimesheets,
      sendReminder,
      markInvoicePaid,
      toggleAutomation,
      runAutomation,
      selectWeek: (week: string) => dispatch({ type: "selectWeek", week }),
      openStaff: (id: string | null) => dispatch({ type: "openStaff", id }),
      openClient: (id: string | null) => dispatch({ type: "openClient", id }),
      resetDemo: () => {
        dispatch({ type: "reset" });
        toast("Demo data reset");
      },
    };
  }, [state]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}

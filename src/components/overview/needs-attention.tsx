"use client";

import { AlertTriangle, CircleCheck, ClipboardX, PoundSterling, TrendingDown, UserMinus, Workflow } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/shared/panel";
import { useStore } from "@/lib/store";
import { needsAttention, type AttentionItem } from "@/lib/metrics";
import { formatCurrency, formatPercent, formatNumber, plural } from "@/lib/format";

export function NeedsAttention() {
  const { state } = useStore();
  const items = needsAttention(state);

  return (
    <Panel>
      <PanelHeader
        title="Needs attention"
        description={items.length ? `${plural(items.length, "item")} to act on` : undefined}
      />
      {items.length === 0 ? (
        <div className="flex items-start gap-3 px-5 pb-5 text-sm">
          <CircleCheck className="mt-0.5 size-5 shrink-0 text-good" aria-hidden />
          <p className="text-muted-foreground">
            <span className="font-medium text-foreground">Nothing needs your attention.</span> Late timesheets, overdue invoices and failed automations will appear here.
          </p>
        </div>
      ) : (
        <ul className="divide-y border-t">
          {items.map((item) => (
            <AttentionRow key={item.id} item={item} />
          ))}
        </ul>
      )}
    </Panel>
  );
}

function AttentionRow({ item }: { item: AttentionItem }) {
  const { state, sendReminder, markInvoicePaid, runAutomation, openClient, openStaff } = useStore();
  let icon: ReactNode;
  let tone = "text-bad bg-bad-soft";
  let title: string;
  let detail: string;
  let action: ReactNode;

  switch (item.kind) {
    case "late-timesheet": {
      const reminded = state.remindedTimesheetIds.includes(item.timesheet.id);
      icon = <ClipboardX aria-hidden />;
      title = `${item.staffName}'s timesheet is ${plural(item.daysLate, "day")} late`;
      detail = item.clientName;
      action = (
        <Button size="sm" variant="outline" disabled={reminded} onClick={() => sendReminder(item.timesheet.id)}>
          {reminded ? "Reminder sent" : "Send reminder"}
        </Button>
      );
      break;
    }
    case "overdue-invoice":
      icon = <PoundSterling aria-hidden />;
      title = `${item.invoice.invoiceNumber} is ${plural(item.daysOverdue, "day")} overdue`;
      detail = `${item.clientName}, ${formatCurrency(item.invoice.amount)}`;
      action = (
        <Button size="sm" variant="outline" onClick={() => markInvoicePaid(item.invoice.id)}>
          Mark as paid
        </Button>
      );
      break;
    case "failed-automation": {
      const running = state.runs.some((r) => r.automationId === item.automation.id && r.status === "Running");
      icon = <Workflow aria-hidden />;
      title = `${item.automation.name} failed`;
      detail = item.run.message.replace(/^Failed: /, "");
      action = (
        <Button size="sm" variant="outline" disabled={running} onClick={() => runAutomation(item.automation.id, { retry: true })}>
          {running ? "Retrying…" : "Retry"}
        </Button>
      );
      break;
    }
    case "at-risk-client":
      icon = <TrendingDown aria-hidden />;
      tone = "text-warn bg-warn-soft";
      title = `${item.client.name} is at risk`;
      detail =
        item.hoursChange !== null && item.hoursChange < 0
          ? `Weekly hours down ${formatPercent(Math.abs(item.hoursChange))} on last month`
          : "Account health marked at risk";
      action = (
        <Button size="sm" variant="outline" onClick={() => openClient(item.client.id)}>
          View client
        </Button>
      );
      break;
    case "under-utilised":
      icon = <UserMinus aria-hidden />;
      tone = "text-warn bg-warn-soft";
      title = `${item.staff.name} is under-utilised`;
      detail = `${formatNumber(item.logged)} of ${item.contracted} contracted hours last week`;
      action = (
        <Button size="sm" variant="outline" onClick={() => openStaff(item.staff.id)}>
          View staff
        </Button>
      );
      break;
    default:
      icon = <AlertTriangle aria-hidden />;
      title = "";
      detail = "";
  }

  return (
    <li className="flex items-start gap-3 px-5 py-3.5">
      <span className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg [&_svg]:size-4 ${tone}`}>{icon}</span>
      <div className="min-w-0 flex-1 space-y-2">
        <div>
          <p className="text-sm leading-snug font-medium">{title}</p>
          <p className="truncate text-xs text-muted-foreground">{detail}</p>
        </div>
        {action}
      </div>
    </li>
  );
}

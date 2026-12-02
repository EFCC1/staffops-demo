"use client";

import { Copy, Printer } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/shared/panel";
import { useStore } from "@/lib/store";
import { buildWeeklyReport, reportToPlainText } from "@/lib/report";
import { CURRENT_WEEK, TODAY_DATETIME } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

const SECTION_STYLES = {
  Wins: "bg-good",
  Issues: "bg-bad",
  "Next week": "bg-primary",
} as const;

export function ReportView() {
  const { state } = useStore();
  const report = buildWeeklyReport(state, state.selectedWeek);
  const isCurrent = state.selectedWeek === CURRENT_WEEK;

  async function copyReport() {
    try {
      await navigator.clipboard.writeText(reportToPlainText(report));
      toast.success("Report copied");
    } catch {
      toast.error("Could not copy the report. Select the text and copy it instead.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="print-hide flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold tracking-tight">Ready for the Monday meeting</h2>
          <p className="text-sm text-muted-foreground">Written from the data. Change the week in the top bar to see any of the last 6 weeks.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={copyReport}>
            <Copy aria-hidden />
            Copy report
          </Button>
          <Button onClick={() => window.print()}>
            <Printer aria-hidden />
            Print
          </Button>
        </div>
      </div>

      <Panel className="print-plain mx-auto max-w-3xl">
        <article className="px-6 py-7 sm:px-10 sm:py-9">
          <header className="space-y-3 border-b pb-6">
            <p className="text-sm text-muted-foreground">
              StaffOps, {isCurrent ? `week to date as of ${formatDateTime(TODAY_DATETIME)}` : "week complete"}
            </p>
            <h3 className="text-2xl font-semibold tracking-tight text-balance">{report.title}</h3>
            <p className="text-lg leading-relaxed text-pretty">{report.headline}</p>
          </header>
          {report.sections.map((section) => (
            <section key={section.heading} className="border-b py-6 last:border-b-0 last:pb-0">
              <h4 className="mb-3 flex items-center gap-2 font-semibold">
                <span aria-hidden className={cn("h-4 w-1 rounded-full", SECTION_STYLES[section.heading])} />
                {section.heading}
              </h4>
              <ul className="space-y-2 pl-3">
                {section.items.map((item) => (
                  <li key={item} className="relative pl-4 leading-relaxed before:absolute before:top-[0.7em] before:left-0 before:size-1 before:rounded-full before:bg-muted-foreground">
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </article>
      </Panel>
    </div>
  );
}

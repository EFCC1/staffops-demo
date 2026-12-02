"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/shared/panel";
import { useStore } from "@/lib/store";
import { automationImpact } from "@/lib/metrics";
import { formatNumber, formatPercent, plural } from "@/lib/format";

export function AutomationImpact() {
  const { state } = useStore();
  const impact = automationImpact(state);
  const stats = [
    { label: "Runs this week", value: formatNumber(impact.runs) },
    { label: "Success rate", value: formatPercent(impact.successRate) },
    { label: "Hours saved this week", value: formatNumber(impact.hoursSaved) },
  ];

  return (
    <Panel>
      <PanelHeader
        title="Automation impact"
        description={impact.failed ? `${plural(impact.failed, "failed run")} this week` : "No failed runs this week"}
        action={
          <Button variant="ghost" size="sm" asChild>
            <Link href="/automations">View automations</Link>
          </Button>
        }
      />
      <dl className="grid grid-cols-3 gap-px border-t bg-border">
        {stats.map((s) => (
          <div key={s.label} className="bg-card px-4 py-4 first:rounded-bl-xl last:rounded-br-xl sm:px-5">
            <dt className="text-xs leading-tight text-muted-foreground">{s.label}</dt>
            <dd className="mt-1 text-xl font-semibold tracking-tight tabular-nums">{s.value}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

"use client";

import { Building2, ClipboardCheck, PoundSterling, UserRound, Workflow } from "lucide-react";
import type { ActivityItem } from "@/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Panel, PanelHeader } from "@/components/shared/panel";
import { useStore } from "@/lib/store";
import { sortedActivity } from "@/lib/metrics";
import { formatDayMonth, formatTime } from "@/lib/format";

const ICONS = {
  timesheet: ClipboardCheck,
  invoice: PoundSterling,
  automation: Workflow,
  staff: UserRound,
  client: Building2,
} as const;

function ActivityList({ items }: { items: ActivityItem[] }) {
  return (
    <ol className="divide-y">
      {items.map((item) => {
        const Icon = ICONS[item.kind];
        const failed = item.text.includes("failed");
        return (
          <li key={item.id} className="flex items-start gap-3 py-3">
            <span className={`grid size-7 shrink-0 place-items-center rounded-full ${failed ? "bg-bad-soft text-bad" : "bg-muted text-muted-foreground"}`}>
              <Icon className="size-3.5" aria-hidden />
            </span>
            <p className="min-w-0 flex-1 text-sm leading-snug">{item.text}</p>
            <time dateTime={item.at} className="shrink-0 text-xs text-muted-foreground tabular-nums">
              {formatDayMonth(item.at)}, {formatTime(item.at)}
            </time>
          </li>
        );
      })}
    </ol>
  );
}

export function RecentActivity() {
  const { state } = useStore();
  const all = sortedActivity(state.activity);

  return (
    <Panel>
      <PanelHeader
        title="Recent activity"
        description={`Latest 8 of ${all.length}`}
        action={
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                View all
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[85vh] gap-0 p-0 sm:max-w-xl">
              <DialogHeader className="border-b px-5 py-4">
                <DialogTitle>All activity</DialogTitle>
                <DialogDescription>{all.length} events, newest first. Times are UK time.</DialogDescription>
              </DialogHeader>
              <ScrollArea className="h-[60vh] px-5">
                <ActivityList items={all} />
              </ScrollArea>
            </DialogContent>
          </Dialog>
        }
      />
      <div className="border-t px-5">
        <ActivityList items={all.slice(0, 8)} />
      </div>
    </Panel>
  );
}

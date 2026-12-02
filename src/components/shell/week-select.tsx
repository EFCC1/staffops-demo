"use client";

import { CalendarDays } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CURRENT_WEEK, VISIBLE_WEEKS } from "@/lib/constants";
import { formatDate, formatDayMonth } from "@/lib/format";
import { useStore } from "@/lib/store";

export function WeekSelect({ className }: { className?: string }) {
  const { state, selectWeek } = useStore();
  return (
    <Select value={state.selectedWeek} onValueChange={selectWeek}>
      <SelectTrigger aria-label="Choose week" className={className ?? "h-9 bg-background"}>
        <CalendarDays className="text-muted-foreground" aria-hidden />
        <SelectValue>
          w/c {formatDayMonth(state.selectedWeek)}
          <span className="max-sm:hidden"> {state.selectedWeek.slice(0, 4)}</span>
        </SelectValue>
      </SelectTrigger>
      <SelectContent position="popper" align="end">
        {[...VISIBLE_WEEKS].reverse().map((week) => (
          <SelectItem key={week} value={week}>
            w/c {formatDate(week)}
            {week === CURRENT_WEEK ? " (this week)" : ""}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

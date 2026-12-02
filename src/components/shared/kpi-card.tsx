import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Panel } from "./panel";

export interface Delta {
  /** Change against last week. Positive means the number went up. */
  change: number;
  text: string;
  /** Whether a rise is good news for this metric. */
  higherIsBetter: boolean;
}

export function DeltaText({ delta }: { delta: Delta }) {
  const flat = delta.change === 0;
  const good = flat ? null : delta.change > 0 === delta.higherIsBetter;
  const Icon = flat ? Minus : delta.change > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <p className={cn("flex items-center gap-1 text-xs font-medium", good === null && "text-muted-foreground", good === true && "text-good", good === false && "text-bad")}>
      <Icon className="size-3.5 shrink-0" aria-hidden />
      <span>{delta.text}</span>
    </p>
  );
}

export function KpiCard({
  label,
  value,
  sub,
  delta,
  icon,
  children,
}: {
  label: string;
  value: string;
  sub?: ReactNode;
  delta?: Delta;
  icon: ReactNode;
  children?: ReactNode;
}) {
  return (
    <Panel className="flex flex-col gap-3 p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span className="grid size-8 place-items-center rounded-lg bg-teal-soft text-primary [&_svg]:size-4">{icon}</span>
      </div>
      <div className="space-y-1">
        <p className="text-[28px] leading-none font-semibold tracking-tight tabular-nums">{value}</p>
        {sub && <div className="text-sm text-muted-foreground">{sub}</div>}
      </div>
      {children}
      {delta && <DeltaText delta={delta} />}
    </Panel>
  );
}

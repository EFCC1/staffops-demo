import { cn } from "@/lib/utils";

type Tone = "good" | "warn" | "bad" | "neutral" | "info";

const TONE_CLASSES: Record<Tone, string> = {
  good: "bg-good-soft text-good ring-good/20",
  warn: "bg-warn-soft text-warn ring-warn/25",
  bad: "bg-bad-soft text-bad ring-bad/20",
  neutral: "bg-neutral-soft text-neutral ring-neutral/15",
  info: "bg-teal-soft text-primary ring-primary/20",
};

const STATUS_TONES: Record<string, Tone> = {
  // Timesheets
  Approved: "good",
  Submitted: "info",
  Late: "bad",
  Draft: "warn",
  Rejected: "bad",
  "Not started": "neutral",
  // Invoices
  Paid: "good",
  Sent: "neutral",
  Overdue: "bad",
  // Staff
  Active: "good",
  Onboarding: "info",
  "On leave": "warn",
  Bench: "neutral",
  // Clients
  Paused: "neutral",
  Healthy: "good",
  "Needs attention": "warn",
  "At risk": "bad",
  // Runs
  Success: "good",
  Failed: "bad",
  Running: "info",
};

/** A status label. Colour is always paired with the text and a shape marker. */
export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const tone = STATUS_TONES[status] ?? "neutral";
  return (
    <span
      className={cn(
        "inline-flex h-5.5 shrink-0 items-center gap-1.5 rounded-full px-2 text-xs font-medium whitespace-nowrap ring-1 ring-inset",
        TONE_CLASSES[tone],
        className,
      )}
    >
      <span
        aria-hidden
        className={cn("size-1.5 rounded-full bg-current", status === "Running" && "animate-pulse", tone === "neutral" && "rounded-[2px]")}
      />
      {status}
    </span>
  );
}

export function ToolBadge({ tool }: { tool: "n8n" | "Claude Code" }) {
  return (
    <span className="inline-flex h-5.5 items-center rounded-md bg-muted px-2 text-xs font-medium text-foreground ring-1 ring-border ring-inset">
      {tool}
    </span>
  );
}

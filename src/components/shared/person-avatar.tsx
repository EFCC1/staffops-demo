import { cn } from "@/lib/utils";
import { initials } from "@/lib/format";

// Muted, distinguishable backgrounds; text stays dark for contrast.
const PALETTE = [
  "bg-teal-100 text-teal-900",
  "bg-sky-100 text-sky-900",
  "bg-amber-100 text-amber-900",
  "bg-rose-100 text-rose-900",
  "bg-violet-100 text-violet-900",
  "bg-lime-100 text-lime-900",
  "bg-slate-200 text-slate-800",
  "bg-orange-100 text-orange-900",
];

function colourFor(name: string): string {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return PALETTE[hash % PALETTE.length];
}

export function PersonAvatar({ name, size = "md", className }: { name: string; size?: "sm" | "md" | "lg"; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center rounded-full font-semibold",
        size === "sm" && "size-7 text-[11px]",
        size === "md" && "size-8 text-xs",
        size === "lg" && "size-12 text-base",
        colourFor(name),
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}

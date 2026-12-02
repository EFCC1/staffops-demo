"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function DemoBanner() {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;
  return (
    <div className="print-hide flex items-center gap-3 border-b border-primary/15 bg-teal-soft px-4 py-1.5 text-xs text-foreground sm:text-[13px] lg:px-6">
      <p className="min-w-0 flex-1">
        Demo built by <span className="font-medium">Olafusi Tofunmi</span> for the Winnors AI Automation Specialist role. All data is sample data.
      </p>
      <Button variant="ghost" size="icon-sm" onClick={() => setDismissed(true)} aria-label="Dismiss demo banner" className="shrink-0 text-muted-foreground">
        <X />
      </Button>
    </div>
  );
}

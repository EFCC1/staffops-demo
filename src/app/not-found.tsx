import type { Metadata } from "next";
import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DemoBanner } from "@/components/shell/demo-banner";

export const metadata: Metadata = {
  title: "Page not found",
  description: "This page does not exist in the StaffOps demo.",
};

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <DemoBanner />
      <main className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-24 text-center">
        <span className="grid size-12 place-items-center rounded-full bg-teal-soft text-primary">
          <Compass className="size-6" aria-hidden />
        </span>
        <div className="space-y-1.5">
          <h1 className="text-xl font-semibold tracking-tight">This page does not exist</h1>
          <p className="max-w-sm text-sm text-muted-foreground">The link may be out of date. Everything in the demo is reachable from the sidebar.</p>
        </div>
        <Button asChild>
          <Link href="/">Go to Overview</Link>
        </Button>
      </main>
    </div>
  );
}

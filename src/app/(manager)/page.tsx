import type { Metadata } from "next";
import { OverviewView } from "@/components/overview/overview-view";

export const metadata: Metadata = {
  // The layout's title template does not apply to a page in the same folder, so set it in full.
  title: { absolute: "Overview | StaffOps Demo" },
  description: "What needs your attention this week, and how the business is doing.",
};

export default function OverviewPage() {
  return <OverviewView />;
}

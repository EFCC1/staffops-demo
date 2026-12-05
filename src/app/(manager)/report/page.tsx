import type { Metadata } from "next";
import { ReportView } from "@/components/report/report-view";

export const metadata: Metadata = {
  title: "Weekly Report",
  description: "A written summary of the week, ready for the Monday meeting.",
};

export default function ReportPage() {
  return <ReportView />;
}

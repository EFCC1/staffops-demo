import type { Metadata } from "next";
import { TimesheetsView } from "@/components/timesheets/timesheets-view";

export const metadata: Metadata = {
  title: "Timesheets",
  description: "Review, approve and chase this week's timesheets.",
};

export default function TimesheetsPage() {
  return <TimesheetsView />;
}

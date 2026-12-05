import type { Metadata } from "next";
import { AutomationsView } from "@/components/automations/automations-view";

export const metadata: Metadata = {
  title: "Automations",
  description: "The workflows that run the routine work, and how they are performing.",
};

export default function AutomationsPage() {
  return <AutomationsView />;
}

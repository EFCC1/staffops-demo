import type { Metadata } from "next";
import { StaffView } from "@/components/staff/staff-view";

export const metadata: Metadata = {
  title: "Staff",
  description: "Every remote staff member, their client, hours and utilisation.",
};

export default function StaffPage() {
  return <StaffView />;
}

import { Building2, ClipboardCheck, FileText, LayoutDashboard, Users, Workflow, type LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  usesWeek: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Overview", icon: LayoutDashboard, usesWeek: false },
  { href: "/staff", label: "Staff", icon: Users, usesWeek: false },
  { href: "/timesheets", label: "Timesheets", icon: ClipboardCheck, usesWeek: true },
  { href: "/clients", label: "Clients & Billing", icon: Building2, usesWeek: false },
  { href: "/automations", label: "Automations", icon: Workflow, usesWeek: false },
  { href: "/report", label: "Weekly Report", icon: FileText, usesWeek: true },
];

export function navItemFor(pathname: string): NavItem | undefined {
  return NAV_ITEMS.find((item) => (item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)));
}

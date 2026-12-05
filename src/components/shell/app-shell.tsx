"use client";

import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { StaffSheet } from "@/components/sheets/staff-sheet";
import { ClientSheet } from "@/components/sheets/client-sheet";
import { Brand, SidebarFooter, SidebarNav } from "./sidebar-nav";
import { DemoBanner } from "./demo-banner";
import { GlobalSearch } from "./global-search";
import { UserMenu, type ShellUser } from "./user-menu";
import { WeekSelect } from "./week-select";
import { navItemFor } from "./nav";
import { useStore } from "@/lib/store";

export function AppShell({ children, user, bell }: { children: ReactNode; user: ShellUser; bell: ReactNode }) {
  const { resetDemo } = useStore();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const item = navItemFor(pathname);
  const title = item?.label ?? "Page not found";

  return (
    <div className="min-h-screen">
      <aside className="print-hide fixed inset-y-0 left-0 z-30 hidden w-60 flex-col gap-6 border-r bg-sidebar px-3 py-4 lg:flex">
        <Brand />
        <SidebarNav />
        <div className="mt-auto">
          <SidebarFooter />
        </div>
      </aside>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="w-72 gap-6 px-3 py-4 sm:max-w-72">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SheetDescription className="sr-only">Main navigation</SheetDescription>
          <Brand />
          <SidebarNav onNavigate={() => setMenuOpen(false)} />
          <div className="mt-auto">
            <SidebarFooter />
          </div>
        </SheetContent>
      </Sheet>

      <div className="flex min-h-screen min-w-0 flex-col lg:pl-60">
        <DemoBanner />
        <header className="print-hide sticky top-0 z-20 border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
          <div className="mx-auto flex h-14 w-full max-w-[1400px] items-center gap-3 px-4 sm:px-6">
            <Button variant="ghost" size="icon" className="-ml-1.5 size-9 lg:hidden" onClick={() => setMenuOpen(true)} aria-label="Open menu">
              <Menu className="size-5" />
            </Button>
            <h1 className="min-w-0 truncate text-base font-semibold tracking-tight sm:text-lg">{title}</h1>
            <div className="ml-auto flex items-center gap-2">
              <div className="hidden md:block md:w-64 xl:w-80">
                <GlobalSearch />
              </div>
              {item?.usesWeek && (
                <div className="hidden sm:block">
                  <WeekSelect />
                </div>
              )}
              {bell}
              <UserMenu user={user} onResetDemo={resetDemo} />
            </div>
          </div>
          <div className="flex gap-2 px-4 pb-3 md:hidden">
            <div className="min-w-0 flex-1">
              <GlobalSearch />
            </div>
            {item?.usesWeek && (
              <div className="sm:hidden">
                <WeekSelect className="h-9 bg-background" />
              </div>
            )}
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6">{children}</main>
      </div>

      <StaffSheet />
      <ClientSheet />
    </div>
  );
}

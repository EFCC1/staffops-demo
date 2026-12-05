import { requireEmployee } from "@/lib/auth";
import { Brand } from "@/components/shell/sidebar-nav";
import { DemoBanner } from "@/components/shell/demo-banner";
import { NotificationBell } from "@/components/shell/notification-bell";
import { UserMenu } from "@/components/shell/user-menu";

/** The employee area: no sidebar, just the brand, the bell and the account menu. */
export default async function EmployeeLayout({ children }: LayoutProps<"/me">) {
  const user = await requireEmployee();
  return (
    <div className="flex min-h-screen flex-col">
      <DemoBanner />
      <header className="sticky top-0 z-20 border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center gap-3 px-4 sm:px-6">
          <Brand href="/me" />
          <div className="ml-auto flex items-center gap-1.5">
            <NotificationBell userId={user.id} />
            <UserMenu user={{ fullName: user.fullName, email: user.email, role: user.role }} />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">{children}</main>
    </div>
  );
}

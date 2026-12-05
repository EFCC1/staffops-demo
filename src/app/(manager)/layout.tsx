import { requireManager } from "@/lib/auth";
import { loadDashboardData } from "@/lib/dashboard-data";
import { StoreProvider } from "@/lib/store";
import { AppShell } from "@/components/shell/app-shell";
import { NotificationBell } from "@/components/shell/notification-bell";

/** Every manager page sits inside this layout, so nobody else can open them. */
export default async function ManagerLayout({ children }: LayoutProps<"/">) {
  const user = await requireManager();
  const data = await loadDashboardData();
  return (
    <StoreProvider data={data}>
      <AppShell
        user={{ fullName: user.fullName, email: user.email, role: user.role }}
        bell={<NotificationBell userId={user.id} />}
      >
        {children}
      </AppShell>
    </StoreProvider>
  );
}

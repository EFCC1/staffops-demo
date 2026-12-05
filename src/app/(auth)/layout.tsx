import { Brand } from "@/components/shell/sidebar-nav";
import { DemoBanner } from "@/components/shell/demo-banner";

/** Sign-in, reset and set-password pages: one quiet column, the brand at the top. */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen flex-col">
      <DemoBanner />
      <header className="px-4 pt-6 sm:px-8 sm:pt-8">
        <Brand href="/login" />
      </header>
      <main className="flex flex-1 justify-center px-4 pt-10 pb-16 sm:pt-16">
        <div className="w-full max-w-[25rem]">{children}</div>
      </main>
    </div>
  );
}

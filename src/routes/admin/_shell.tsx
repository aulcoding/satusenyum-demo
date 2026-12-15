import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { AdminSidebar } from "@/components/admin-console/AdminSidebar";
import { hydrateSession } from "@/lib/api-client";
import { useAuthStore } from "@/lib/auth-store";

function ConsoleLayout() {
  return (
    <div className="flex min-h-svh bg-background">
      <AdminSidebar />
      <main className="min-w-0 flex-1">
        <Outlet />
      </main>
    </div>
  );
}

// The console's shell: a left rail instead of the tab bar. Same guard as /admin/_authed.
export const Route = createFileRoute("/admin/_shell")({
  async beforeLoad({ location }) {
    if (!useAuthStore.getState().hydrated) await hydrateSession();
    if (!useAuthStore.getState().currentUser) {
      throw redirect({ to: "/admin/masuk", search: { redirect: location.pathname } });
    }
  },
  component: ConsoleLayout,
});

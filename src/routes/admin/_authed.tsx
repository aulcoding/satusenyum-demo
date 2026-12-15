import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { hydrateSession } from "@/lib/api-client";
import { useAuthStore } from "@/lib/auth-store";
import { copy } from "@/lib/copy";
import { useSignOut } from "@/services/session";

const tabClass =
  "inline-flex h-11 items-center justify-center rounded-md px-2.5 text-small font-medium text-muted-foreground hover:text-foreground data-[status=active]:bg-muted data-[status=active]:font-semibold data-[status=active]:text-foreground max-sm:flex-1 sm:px-3";

function AdminLayout() {
  const signOut = useSignOut();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <nav
          className="mx-auto flex max-w-[1120px] flex-wrap items-center gap-1 px-4 py-2 sm:min-h-16 sm:flex-nowrap"
          aria-label={copy.admin.nav}
        >
          <Logo className="mr-2 sm:mr-4" />
          {/* Below sm the three tabs take their own row, equal widths: the logo, three tabs and
              the sign-out measured 451px in 360px. Styled by the router's data-status, so the
              active colour replaces the resting one instead of sitting beside it. */}
          <div className="order-last flex w-full gap-1 sm:order-none sm:w-auto">
            <Link
              to="/admin"
              activeOptions={{ exact: true }}
              className={tabClass}
              activeProps={{ "aria-current": "page" }}
            >
              {copy.admin.dashboard}
            </Link>
            <Link to="/admin/donasi" className={tabClass} activeProps={{ "aria-current": "page" }}>
              {copy.admin.donations}
            </Link>
            <Link
              to="/admin/kampanye"
              className={tabClass}
              activeProps={{ "aria-current": "page" }}
            >
              {copy.admin.campaigns}
            </Link>
          </div>
          <ThemeToggle className="ml-auto text-muted-foreground hover:text-foreground" />
          {/* Below sm the word is for screen readers only. */}
          <button
            type="button"
            className="inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-md px-2.5 text-small font-medium text-muted-foreground hover:text-foreground"
            onClick={() =>
              signOut.mutate(undefined, { onSettled: () => navigate({ to: "/admin/masuk" }) })
            }
          >
            <LogOut size={18} strokeWidth={1.75} aria-hidden />{" "}
            <span className="max-sm:sr-only">{copy.admin.signOut}</span>
          </button>
        </nav>
      </header>
      <main className="mx-auto max-w-[1120px] px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}

// Every /admin page but the sign-in sits under this guard. It is a courtesy:
// the API answers 401 or 403 on its own whatever the screen shows.
export const Route = createFileRoute("/admin/_authed")({
  async beforeLoad({ location }) {
    if (!useAuthStore.getState().hydrated) await hydrateSession();
    if (!useAuthStore.getState().currentUser) {
      throw redirect({ to: "/admin/masuk", search: { redirect: location.pathname } });
    }
  },
  component: AdminLayout,
});

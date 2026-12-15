import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";
import { DemoBanner } from "@/demo/DemoBanner";

function RootLayout() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Outlet />
      {import.meta.env.VITE_DEMO && <DemoBanner />}
    </div>
  );
}

// After the component, so the route file reads top-down.
export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: RootLayout,
});

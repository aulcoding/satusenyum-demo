import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { PublicFooter } from "@/components/PublicFooter";
import { PublicHeader } from "@/components/PublicHeader";

function PublicLayout() {
  const onHome = useRouterState({ select: (state) => state.location.pathname === "/" });

  // The home runs full width on the layout grid (its hero sits under the header). Every other
  // page keeps its 720px column until its own ticket moves it onto the grid (DESIGN.md §5).
  function page() {
    if (onHome) return <Outlet />;

    return (
      <div className="page-container pt-24 pb-8">
        <div className="mx-auto w-full max-w-[720px]">
          <Outlet />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <PublicHeader />
      <main className="flex-1">{page()}</main>
      <PublicFooter />
    </div>
  );
}

export const Route = createFileRoute("/_public")({
  component: PublicLayout,
});

import { createFileRoute } from "@tanstack/react-router";
import { DashboardPage } from "@/components/admin-console/DashboardPage";

export const Route = createFileRoute("/admin/_shell/dasbor")({
  component: DashboardPage,
});

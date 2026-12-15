import { createFileRoute } from "@tanstack/react-router";
import { AlertCircle } from "lucide-react";
import { DashboardCampaigns } from "@/components/dashboard/DashboardCampaigns";
import { DashboardLatest } from "@/components/dashboard/DashboardLatest";
import { DashboardTotal } from "@/components/dashboard/DashboardTotal";
import { DashboardWaiting } from "@/components/dashboard/DashboardWaiting";
import { Alert } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { copy } from "@/lib/copy";
import { useGetAdminDashboard } from "@/services/generated/admin/admin";

const dashboardCopy = copy.adminDashboard;

function Loading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label={copy.loading}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-36 rounded-lg" />
        <Skeleton className="h-36 rounded-lg" />
      </div>
      <Skeleton className="h-40 rounded-lg" />
      <Skeleton className="h-56 rounded-lg" />
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="font-display text-title font-bold text-foreground">{title}</h2>
      {children}
    </section>
  );
}

function DashboardBody() {
  const dashboard = useGetAdminDashboard();

  if (dashboard.isPending) return <Loading />;
  if (dashboard.isError) {
    return (
      <Alert variant="destructive">
        <AlertCircle strokeWidth={1.75} aria-hidden /> {dashboardCopy.error}
      </Alert>
    );
  }
  const summary = dashboard.data;

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <DashboardWaiting count={summary.waiting_count} oldestAt={summary.oldest_waiting_at} />
        <DashboardTotal total={summary.raised_total} week={summary.raised_week} />
      </div>
      <Section title={dashboardCopy.campaigns.heading}>
        <DashboardCampaigns campaigns={summary.campaigns} />
      </Section>
      <Section title={dashboardCopy.latest.heading}>
        <DashboardLatest latest={summary.latest} />
      </Section>
    </div>
  );
}

function AdminDashboardPage() {
  return (
    <>
      <h1 className="mb-6 font-display text-headline font-bold text-foreground">
        {dashboardCopy.heading}
      </h1>
      <DashboardBody />
    </>
  );
}

// The admin's home (wireframes/admin-dashboard.md).
export const Route = createFileRoute("/admin/_authed/")({
  component: AdminDashboardPage,
});

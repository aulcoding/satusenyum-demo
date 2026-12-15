import { copy } from "@/lib/copy";
import { rupiah } from "@/lib/rupiah";

const dashboardCopy = copy.adminDashboard;

export function DashboardTotal({ total, week }: { total: number; week: number }) {
  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <p className="text-small font-medium text-muted-foreground">{dashboardCopy.total.label}</p>
      <p className="tabular font-display text-headline font-bold text-foreground">
        {rupiah(total)}
      </p>
      <p className="text-small text-muted-foreground">{dashboardCopy.total.allTime}</p>
      <p className="tabular mt-3 text-subtitle font-semibold text-foreground">{rupiah(week)}</p>
      <p className="text-small text-muted-foreground">{dashboardCopy.total.week}</p>
    </div>
  );
}

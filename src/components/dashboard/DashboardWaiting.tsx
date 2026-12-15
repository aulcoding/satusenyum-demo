import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { copy } from "@/lib/copy";
import { ago } from "@/lib/wib";

const dashboardCopy = copy.adminDashboard;

/** What waits for a check: the one block the admin acts on, so it is the one that links. */
export function DashboardWaiting({ count, oldestAt }: { count: number; oldestAt: string | null }) {
  if (count === 0 || !oldestAt) {
    return (
      <div className="rounded-lg border border-border bg-card p-5">
        <p className="text-small font-medium text-muted-foreground">
          {dashboardCopy.waiting.label}
        </p>
        <p className="mt-1 text-body text-foreground">{dashboardCopy.waiting.none}</p>
      </div>
    );
  }

  return (
    <Link
      to="/admin/donasi"
      search={{ status: "awaiting_review" }}
      className="flex min-h-11 items-center justify-between gap-3 rounded-lg border border-primary bg-accent p-5 text-accent-foreground"
    >
      <span>
        <span className="block text-small font-medium">{dashboardCopy.waiting.label}</span>
        <span className="tabular block font-display text-headline font-bold">
          {dashboardCopy.waiting.count(count)}
        </span>
        <span className="block text-small">{dashboardCopy.waiting.oldest(ago(oldestAt))}</span>
      </span>
      <ChevronRight size={20} strokeWidth={1.75} aria-hidden />
    </Link>
  );
}

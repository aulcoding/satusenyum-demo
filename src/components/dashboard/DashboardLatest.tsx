import { Link } from "@tanstack/react-router";
import { copy } from "@/lib/copy";
import { rupiah } from "@/lib/rupiah";
import { ago } from "@/lib/wib";
import type { AdminDashboard } from "@/services/generated/api.schemas";

const dashboardCopy = copy.adminDashboard;
const listClass = "divide-y divide-border rounded-lg border border-border bg-card";
const emptyClass =
  "rounded-lg border border-dashed border-input bg-card p-5 text-body text-muted-foreground";

export function DashboardLatest({ latest }: { latest: AdminDashboard["latest"] }) {
  if (latest.length === 0) return <p className={emptyClass}>{dashboardCopy.latest.empty}</p>;

  return (
    <ul className={listClass}>
      {latest.map((donation) => (
        <li key={donation.id}>
          <Link
            to="/admin/donasi/$id"
            params={{ id: String(donation.id) }}
            className="flex items-start justify-between gap-4 px-4 py-4 hover:bg-muted/60"
          >
            <span className="min-w-0 space-y-0.5">
              <span className="block text-body font-semibold text-foreground">
                {donation.donor_name}
              </span>
              <span className="block truncate text-small text-muted-foreground">
                {donation.campaign_title}
              </span>
              <span className="block text-small text-muted-foreground">
                {ago(donation.confirmed_at)}
              </span>
            </span>
            <span className="tabular shrink-0 text-right text-subtitle font-semibold text-foreground">
              {rupiah(donation.received_amount)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

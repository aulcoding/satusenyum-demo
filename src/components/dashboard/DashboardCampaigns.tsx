import { Link } from "@tanstack/react-router";
import { CampaignProgress } from "@/components/campaigns/CampaignProgress";
import { copy } from "@/lib/copy";
import type { AdminDashboard } from "@/services/generated/api.schemas";

const dashboardCopy = copy.adminDashboard;
const listClass = "divide-y divide-border rounded-lg border border-border bg-card";
const emptyClass =
  "rounded-lg border border-dashed border-input bg-card p-5 text-body text-muted-foreground";

export function DashboardCampaigns({ campaigns }: { campaigns: AdminDashboard["campaigns"] }) {
  if (campaigns.length === 0) return <p className={emptyClass}>{dashboardCopy.campaigns.empty}</p>;

  return (
    <ul className={listClass}>
      {campaigns.map((campaign) => (
        <li key={campaign.id}>
          <Link
            to="/admin/kampanye/$id"
            params={{ id: String(campaign.id) }}
            className="block space-y-2 px-4 py-4 hover:bg-muted/60"
          >
            <span className="block text-body font-semibold text-foreground">{campaign.title}</span>
            <CampaignProgress raised={campaign.raised_amount} target={campaign.target_amount} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

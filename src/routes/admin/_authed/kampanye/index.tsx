import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertCircle, Clock, Layers, Plus } from "lucide-react";
import { CampaignFundBadge } from "@/components/campaigns/CampaignFundBadge";
import { CampaignStatusBadge } from "@/components/campaigns/CampaignStatusBadge";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { copy } from "@/lib/copy";
import { rupiah } from "@/lib/rupiah";
import { useAdminCampaigns } from "@/services/campaigns";

function AdminCampaignsPage() {
  const campaigns = useAdminCampaigns();
  const rows = campaigns.data?.pages.flatMap((page) => page.data) ?? [];

  function more() {
    if (!campaigns.hasNextPage) return null;

    return (
      <Button
        variant="outline"
        className="mt-4 w-full"
        disabled={campaigns.isFetchingNextPage}
        onClick={() => campaigns.fetchNextPage()}
      >
        {copy.home.more}
      </Button>
    );
  }

  function body() {
    if (campaigns.isPending) {
      return (
        <div className="space-y-2" aria-busy="true" aria-label={copy.loading}>
          {["first", "second", "third"].map((key) => (
            <Skeleton key={key} className="h-20 rounded-lg" />
          ))}
        </div>
      );
    }
    if (campaigns.isError) {
      return (
        <Alert variant="destructive">
          <AlertCircle strokeWidth={1.75} aria-hidden /> {copy.admin.error}
        </Alert>
      );
    }
    if (rows.length === 0) {
      return (
        <Empty className="border border-dashed border-input bg-card">
          <EmptyHeader>
            <EmptyMedia>
              <Layers className="text-muted-foreground" size={48} strokeWidth={1.25} aria-hidden />
            </EmptyMedia>
            <EmptyDescription>{copy.admin.empty}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      );
    }

    return (
      <>
        <ul className="divide-y divide-border rounded-lg border border-border bg-card">
          {rows.map((campaign) => (
            <li key={campaign.id}>
              <Link
                to="/admin/kampanye/$id"
                params={{ id: String(campaign.id) }}
                className="flex flex-col gap-3 px-4 py-4 hover:bg-muted/60 md:flex-row md:items-center"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <p className="text-subtitle font-semibold text-foreground">{campaign.title}</p>
                  <div className="flex flex-wrap gap-2">
                    <CampaignStatusBadge status={campaign.status} />
                    <CampaignFundBadge fundType={campaign.fund_type} />
                    {Boolean(campaign.waiting_count) && (
                      <Badge className="bg-warning text-warning-foreground">
                        <Clock strokeWidth={1.75} aria-hidden />{" "}
                        {copy.admin.waiting(campaign.waiting_count ?? 0)}
                      </Badge>
                    )}
                  </div>
                </div>
                <p className="tabular text-small text-muted-foreground md:text-right">
                  <span className="block font-semibold text-foreground">
                    {rupiah(campaign.raised_amount)}
                  </span>{" "}
                  {copy.raised.of} {rupiah(campaign.target_amount)}
                </p>
              </Link>
            </li>
          ))}
        </ul>
        {more()}
      </>
    );
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-headline font-bold text-foreground">
          {copy.admin.heading}
        </h1>
        <Button asChild>
          <Link to="/admin/kampanye/baru">
            <Plus strokeWidth={1.75} aria-hidden /> {copy.admin.create}
          </Link>
        </Button>
      </div>
      {body()}
    </>
  );
}

export const Route = createFileRoute("/admin/_authed/kampanye/")({
  component: AdminCampaignsPage,
});

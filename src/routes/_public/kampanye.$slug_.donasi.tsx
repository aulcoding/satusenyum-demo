import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, Navigate, useNavigate } from "@tanstack/react-router";
import { isAxiosError } from "axios";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { CampaignFundBadge } from "@/components/campaigns/CampaignFundBadge";
import { DonationForm } from "@/components/donations/DonationForm";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { refusalCode } from "@/lib/api-errors";
import { copy } from "@/lib/copy";
import { useStartDonation } from "@/services/donations";
import { getGetCampaignQueryKey, useGetCampaign } from "@/services/generated/campaigns/campaigns";

// The `_` after $slug keeps this page beside the campaign page, not inside it.
function DonatePage() {
  const { slug } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const campaign = useGetCampaign(slug);
  const start = useStartDonation(slug);

  if (campaign.isPending) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label={copy.loading}>
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-44" />
      </div>
    );
  }
  // Unknown or draft: the campaign page says "not found".
  if (campaign.isError && isAxiosError(campaign.error) && campaign.error.response?.status === 404) {
    return <Navigate to="/kampanye/$slug" params={{ slug }} replace />;
  }
  if (campaign.isError) {
    return (
      <div className="space-y-4">
        <Alert variant="destructive">
          <AlertCircle strokeWidth={1.75} aria-hidden /> {copy.home.error}
        </Alert>
        <Button variant="outline" onClick={() => campaign.refetch()}>
          {copy.home.retry}
        </Button>
      </div>
    );
  }
  // Closed: the campaign page says so, with no way to donate.
  if (campaign.data.status !== "open") {
    return <Navigate to="/kampanye/$slug" params={{ slug }} replace />;
  }

  const shown = campaign.data;

  return (
    <>
      <Link
        to="/kampanye/$slug"
        params={{ slug }}
        className="mb-4 inline-flex h-11 items-center gap-1.5 text-small font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft size={18} strokeWidth={1.75} aria-hidden /> {copy.donate.cancel}
      </Link>
      <div className="space-y-6">
        <div className="space-y-3">
          <CampaignFundBadge fundType={shown.fund_type} />
          <h1 className="font-display text-headline font-bold text-foreground">
            {copy.donate.heading(shown.title)}
          </h1>
        </div>
        <DonationForm
          saving={start.isPending}
          error={start.error}
          onSubmit={(body) =>
            start.mutate(body, {
              onSuccess: (donation) =>
                navigate({ to: "/donasi/$token", params: { token: donation.token } }),
              // Closed while the form was open: the campaign page shows it closed.
              onError(error) {
                if (refusalCode(error) !== "campaign_closed") return;
                queryClient.invalidateQueries({ queryKey: getGetCampaignQueryKey(slug) });
                navigate({ to: "/kampanye/$slug", params: { slug } });
              },
            })
          }
        />
      </div>
    </>
  );
}

export const Route = createFileRoute("/_public/kampanye/$slug_/donasi")({
  component: DonatePage,
});

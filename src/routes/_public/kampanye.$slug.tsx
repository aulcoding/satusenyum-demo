import { createFileRoute, Link } from "@tanstack/react-router";
import { isAxiosError } from "axios";
import { AlertCircle, ArrowLeft, HandHeart, Layers, SearchX, Share2 } from "lucide-react";
import { useState } from "react";
import { CampaignCover } from "@/components/campaigns/CampaignCover";
import { CampaignFundBadge } from "@/components/campaigns/CampaignFundBadge";
import { CampaignProgress } from "@/components/campaigns/CampaignProgress";
import { CampaignUpdateList } from "@/components/campaigns/CampaignUpdateList";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { copy } from "@/lib/copy";
import { rupiah } from "@/lib/rupiah";
import { ago } from "@/lib/wib";
import { useCampaignDonors } from "@/services/donations";
import type { Campaign } from "@/services/generated/api.schemas";
import { useGetCampaign } from "@/services/generated/campaigns/campaigns";

function OtherCampaigns() {
  return (
    <Button variant="outline" asChild>
      <Link to="/">{copy.campaign.otherCampaigns}</Link>
    </Button>
  );
}

function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

  // The device's share sheet; where there is none (most desktops) the link is
  // copied instead (wireframes/campaign.md).
  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title, url }).catch(() => undefined);
      return;
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex items-center gap-2">
      <Button variant="outline" aria-label={copy.campaign.share} onClick={share}>
        <Share2 strokeWidth={1.75} aria-hidden />
        <span className="max-sm:sr-only">{copy.campaign.share}</span>
      </Button>
      <span role="status" className="text-small text-muted-foreground">
        {copied && copy.campaign.copied}
      </span>
    </div>
  );
}

function DonateOrClosed({ campaign }: { campaign: Campaign }) {
  if (campaign.status === "closed") {
    return (
      <div className="space-y-3">
        <Alert variant="warning">
          <Layers strokeWidth={1.75} aria-hidden /> {copy.campaign.closed}
        </Alert>
        <OtherCampaigns />
      </div>
    );
  }

  return (
    <div className="flex gap-3">
      <Button variant="cta" className="flex-1" asChild>
        <Link to="/kampanye/$slug/donasi" params={{ slug: campaign.slug }}>
          <HandHeart strokeWidth={1.75} aria-hidden /> {copy.campaign.donate}
        </Link>
      </Button>
      <ShareButton title={campaign.title} />
    </div>
  );
}

/** Confirmed donations, newest first, 10 a page (wireframes/campaign.md). */
function Donors({ slug, count }: { slug: string; count: number }) {
  const donors = useCampaignDonors(slug);
  const rows = donors.data?.pages.flatMap((page) => page.data) ?? [];

  function body() {
    if (donors.isPending) return <Skeleton className="h-32 rounded-lg" aria-label={copy.loading} />;
    if (donors.isError) {
      return (
        <Alert variant="destructive">
          <AlertCircle strokeWidth={1.75} aria-hidden /> {copy.campaign.donorsError}
        </Alert>
      );
    }
    if (rows.length === 0)
      return <p className="text-body text-muted-foreground">{copy.campaign.noDonors}</p>;

    return (
      <>
        <ul className="divide-y divide-border rounded-lg border border-border bg-card">
          {rows.map((donor) => (
            <li key={donor.id} className="flex items-baseline justify-between gap-4 px-4 py-3">
              <span>
                <span className="block text-body font-medium text-foreground">{donor.name}</span>
                <span className="text-small text-muted-foreground">{ago(donor.reviewed_at)}</span>
              </span>
              <span className="tabular text-body font-semibold text-foreground">
                {rupiah(donor.received_amount)}
              </span>
            </li>
          ))}
        </ul>
        {donors.hasNextPage && (
          <Button
            variant="outline"
            className="w-full"
            disabled={donors.isFetchingNextPage}
            onClick={() => donors.fetchNextPage()}
          >
            {copy.campaign.moreDonors}
          </Button>
        )}
      </>
    );
  }

  return (
    <section className="space-y-3 border-t border-border pt-6">
      <h2 className="font-display text-title font-bold text-foreground">
        {copy.campaign.donorsHeading(count)}
      </h2>
      {body()}
    </section>
  );
}

/** What the campaign has told its donors, newest first (wireframes/campaign.md). */
function Updates({ slug }: { slug: string }) {
  return (
    <section className="space-y-3 border-t border-border pt-6">
      <h2 className="font-display text-title font-bold text-foreground">
        {copy.campaign.updatesHeading}
      </h2>
      <CampaignUpdateList
        slug={slug}
        none={<p className="text-body text-muted-foreground">{copy.campaign.noUpdates}</p>}
      />
    </section>
  );
}

function CampaignPage() {
  const { slug } = Route.useParams();
  const campaign = useGetCampaign(slug);

  if (campaign.isPending) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label={copy.loading}>
        <Skeleton className="aspect-[16/9] rounded-lg" />
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-2 rounded-full" />
      </div>
    );
  }
  if (campaign.isError && isAxiosError(campaign.error) && campaign.error.response?.status === 404) {
    return (
      <Empty className="border border-dashed border-input bg-card">
        <EmptyHeader>
          <EmptyMedia>
            <SearchX className="text-muted-foreground" size={48} strokeWidth={1.25} aria-hidden />
          </EmptyMedia>
          <EmptyTitle className="font-display text-title font-bold">
            {copy.campaign.notFound}
          </EmptyTitle>
        </EmptyHeader>
        <EmptyContent>
          <OtherCampaigns />
        </EmptyContent>
      </Empty>
    );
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

  const shown = campaign.data;

  return (
    <>
      <Link
        to="/"
        className="mb-4 inline-flex h-11 items-center gap-1.5 text-small font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft size={18} strokeWidth={1.75} aria-hidden /> {copy.campaign.back}
      </Link>
      <article className="space-y-6">
        <CampaignCover
          url={shown.cover_url}
          title={shown.title}
          className="aspect-[16/9] w-full rounded-lg"
        />
        <div className="space-y-3">
          <CampaignFundBadge fundType={shown.fund_type} />
          <h1 className="font-display text-headline font-bold text-foreground">{shown.title}</h1>
          <CampaignProgress raised={shown.raised_amount} target={shown.target_amount} />
        </div>
        <DonateOrClosed campaign={shown} />
        <p className="text-body whitespace-pre-line text-foreground">{shown.story}</p>
        <Donors slug={shown.slug} count={shown.donation_count} />
        <Updates slug={shown.slug} />
      </article>
    </>
  );
}

export const Route = createFileRoute("/_public/kampanye/$slug")({
  component: CampaignPage,
});

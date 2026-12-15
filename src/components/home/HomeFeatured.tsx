import { Link } from "@tanstack/react-router";
import { HandHeart } from "lucide-react";
import { CampaignCover } from "@/components/campaigns/CampaignCover";
import { CampaignProgress, CampaignRaised } from "@/components/campaigns/CampaignProgress";
import { Reveal } from "@/components/Reveal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { copy } from "@/lib/copy";
import type { Campaign } from "@/services/generated/api.schemas";
import { HomeSectionHead } from "./HomeSectionHead";

// The title is the link and stretches over the card; the donate button sits above it, so the
// two are separate targets (no button inside a link).
function FeaturedCard({ campaign }: { campaign: Campaign }) {
  return (
    <article className="group relative isolate min-h-[420px] overflow-hidden rounded-2xl">
      <div className="absolute inset-0 -z-10">
        <CampaignCover
          url={campaign.cover_url}
          title={campaign.title}
          className="h-full w-full transition-transform duration-[600ms] ease-out group-hover:scale-[1.04]"
        />
      </div>
      <div className="photo-scrim absolute inset-0 -z-10" />
      <div className="flex min-h-[420px] flex-col justify-end gap-3 p-5 text-inverse-foreground">
        <Badge className="bg-lime text-lime-foreground">{copy.fundLabel[campaign.fund_type]}</Badge>
        <h3 className="font-display text-title font-bold">
          <Link
            to="/kampanye/$slug"
            params={{ slug: campaign.slug }}
            className="outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-brand-glow"
          >
            {campaign.title}
          </Link>
        </h3>
        <CampaignProgress
          raised={campaign.raised_amount}
          target={campaign.target_amount}
          thin
          onDark
        />
        <Button asChild variant="cta" className="relative z-10 mt-1 w-full">
          <Link to="/kampanye/$slug/donasi" params={{ slug: campaign.slug }}>
            <HandHeart strokeWidth={1.75} aria-hidden /> {copy.home.donate}
          </Link>
        </Button>
      </div>
    </article>
  );
}

// The next two, small: photo beside title.
function FeaturedRow({ campaign }: { campaign: Campaign }) {
  return (
    <Link
      to="/kampanye/$slug"
      params={{ slug: campaign.slug }}
      className="group flex items-center gap-4 rounded-xl border border-border bg-card p-3 shadow-card transition-colors duration-500 ease-out pointer-fine:hover:border-primary/30"
    >
      <div className="size-24 shrink-0 overflow-hidden rounded-lg">
        <CampaignCover
          url={campaign.cover_url}
          title={campaign.title}
          className="h-full w-full transition-transform duration-[600ms] ease-out group-hover:scale-[1.04]"
        />
      </div>
      <div className="min-w-0 space-y-1.5">
        <h3 className="line-clamp-2 font-display text-body leading-snug font-bold text-foreground group-hover:text-primary">
          {campaign.title}
        </h3>
        <CampaignRaised raised={campaign.raised_amount} target={campaign.target_amount} />
      </div>
    </Link>
  );
}

/**
 * The newest open campaign as a photo card, then the next two. While the list loads, one
 * placeholder; with no campaign, nothing (the page decides by passing none).
 */
export function HomeFeatured({ campaigns, loading }: { campaigns: Campaign[]; loading: boolean }) {
  const [first, ...rest] = campaigns;

  if (loading) {
    return (
      <section className="py-16" aria-busy="true" aria-label={copy.loading}>
        <div className="page-container">
          <Skeleton className="min-h-[420px] rounded-2xl" />
        </div>
      </section>
    );
  }
  if (!first) return null;

  return (
    <section className="py-16 lg:py-24">
      <div className="page-container page-grid gap-y-6">
        <div className="col-span-full">
          <HomeSectionHead eyebrow={copy.home.featuredEyebrow} title={copy.home.featuredHeading} />
        </div>
        <Reveal className="col-span-full lg:col-span-7">
          <FeaturedCard campaign={first} />
        </Reveal>
        <div className="col-span-full flex flex-col gap-3 lg:col-span-5 lg:gap-(--grid-gutter)">
          {rest.map((campaign, position) => (
            <Reveal key={campaign.id} step={position}>
              <FeaturedRow campaign={campaign} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

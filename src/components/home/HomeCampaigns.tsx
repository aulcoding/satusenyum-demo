import { Link, useNavigate } from "@tanstack/react-router";
import { AlertCircle, ArrowRight, HandHeart } from "lucide-react";
import { CampaignCover } from "@/components/campaigns/CampaignCover";
import { CampaignProgress } from "@/components/campaigns/CampaignProgress";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { copy } from "@/lib/copy";
import { cn } from "@/lib/utils";
import type { Campaign, CampaignFundType } from "@/services/generated/api.schemas";
import { FUND_ICON, FUND_ORDER } from "./fund-icons";
import { HomeSectionHead } from "./HomeSectionHead";
import { arrowNudge, rowItem, rowScroller } from "./rows";

/** What the row needs from the campaign list; the page shapes it from the query. */
export type CampaignList = {
  /** The campaigns to show, newest first (under "Semua" without the featured three). */
  rows: Campaign[];
  /** No open campaign at all, of any type. */
  nothingOpen: boolean;
  /** The first load: nothing to show yet, not even the chips. */
  pending: boolean;
  /** A chosen fund type still loading: the chips stay, the cards wait. */
  rowPending: boolean;
  failed: boolean;
  hasMore: boolean;
  loadingMore: boolean;
  loadMore: () => void;
  retry: () => void;
};

function FundRow({ value }: { value?: CampaignFundType }) {
  const navigate = useNavigate();
  const items: (CampaignFundType | "all")[] = ["all", ...FUND_ORDER];

  function choose(item: CampaignFundType | "all") {
    let jenis: CampaignFundType | undefined;
    if (item !== "all") jenis = item;
    navigate({ to: "/", search: { jenis }, hash: "kampanye", replace: true, resetScroll: false });
  }

  return (
    <div
      role="group"
      aria-label={copy.home.fundRow}
      className="-mx-(--grid-margin) flex gap-2 overflow-x-auto px-(--grid-margin) pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0"
    >
      {items.map((item) => {
        const Icon = FUND_ICON[item];
        const on = item === (value ?? "all");

        return (
          <button
            key={item}
            type="button"
            onClick={() => choose(item)}
            aria-pressed={on}
            className={cn(
              "inline-flex h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-small font-semibold transition-colors duration-(--duration-hover) ease-snappy",
              on && "border-primary bg-primary text-primary-foreground",
              !on &&
                "border-border bg-card text-foreground pointer-fine:hover:border-primary/40 pointer-fine:hover:bg-accent",
            )}
          >
            <Icon size={18} strokeWidth={1.75} aria-hidden />
            {item === "all" && copy.home.all}
            {item !== "all" && copy.fundLabel[item]}
          </button>
        );
      })}
    </div>
  );
}

// Photo inset in a white card, fund type, title, the bar, the figures, a link.
function StoryCard({ campaign }: { campaign: Campaign }) {
  return (
    <Link
      to="/kampanye/$slug"
      params={{ slug: campaign.slug }}
      className="group flex h-full flex-col rounded-2xl bg-card p-2 shadow-card transition-[translate] duration-500 ease-out pointer-fine:hover:-translate-y-1"
    >
      <div className="overflow-hidden rounded-xl">
        <CampaignCover
          url={campaign.cover_url}
          title={campaign.title}
          className="aspect-[16/11] w-full transition-transform duration-[600ms] ease-out group-hover:scale-[1.04]"
        />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-3 pt-4">
        <Badge className="bg-accent text-accent-foreground">
          {copy.fundLabel[campaign.fund_type]}
        </Badge>
        <h3 className="line-clamp-2 font-display text-subtitle leading-snug font-bold text-foreground group-hover:text-primary">
          {campaign.title}
        </h3>
        <div className="mt-auto space-y-2">
          <CampaignProgress raised={campaign.raised_amount} target={campaign.target_amount} thin />
          <p className="tabular text-small text-muted-foreground">
            {copy.home.count(campaign.donation_count)}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-body font-semibold text-primary">
          {copy.home.seeCampaign}
          <ArrowRight size={18} strokeWidth={1.75} className={arrowNudge} aria-hidden />
        </span>
      </div>
    </Link>
  );
}

function MoreCard({ list }: { list: CampaignList }) {
  if (!list.hasMore) return null;

  return (
    <li className={cn(rowItem, "flex lg:col-span-3")}>
      <button
        type="button"
        disabled={list.loadingMore}
        onClick={list.loadMore}
        className="flex min-h-14 w-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-input bg-card text-body font-semibold text-primary disabled:opacity-50 lg:flex-row lg:rounded-full"
      >
        <ArrowRight size={24} strokeWidth={1.75} aria-hidden /> {copy.home.more}
      </button>
    </li>
  );
}

/**
 * The open campaigns, filtered by fund type through the chips (the URL's `jenis`). Loading,
 * failed and nothing-open take the place of the chips; "no campaign of this type" keeps them,
 * so another type is one tap away.
 */
export function HomeCampaigns({ list, type }: { list: CampaignList; type?: CampaignFundType }) {
  function skeletons() {
    return (
      <div className={rowScroller} aria-busy="true" aria-label={copy.loading}>
        {["first", "second"].map((key) => (
          <div key={key} className={cn(rowItem, "rounded-2xl bg-card p-2")}>
            <Skeleton className="aspect-[16/11] rounded-xl" />
            <div className="space-y-3 p-3">
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-6" />
              <Skeleton className="h-1.5 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  function cards() {
    if (list.rowPending) return skeletons();

    return (
      <>
        {type && list.rows.length === 0 && (
          <p className="rounded-xl bg-card px-4 py-6 text-center text-body text-muted-foreground">
            {copy.home.emptyForType(copy.fundLabel[type].toLowerCase())}
          </p>
        )}
        {(list.rows.length > 0 || list.hasMore) && (
          <ul className={rowScroller}>
            {list.rows.map((campaign) => (
              <li key={campaign.id} className={rowItem}>
                <StoryCard campaign={campaign} />
              </li>
            ))}
            <MoreCard list={list} />
          </ul>
        )}
      </>
    );
  }

  function body() {
    if (list.pending) return skeletons();
    if (list.failed) {
      return (
        <div className="space-y-4">
          <Alert variant="destructive">
            <AlertCircle strokeWidth={1.75} aria-hidden /> {copy.home.error}
          </Alert>
          <Button variant="outline" onClick={list.retry}>
            {copy.home.retry}
          </Button>
        </div>
      );
    }
    if (list.nothingOpen) {
      return (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-input bg-card px-6 py-12 text-center">
          <HandHeart size={48} strokeWidth={1.25} className="text-muted-foreground" aria-hidden />
          <p className="text-body text-muted-foreground">{copy.home.empty}</p>
        </div>
      );
    }

    return (
      <>
        <FundRow value={type} />
        {cards()}
      </>
    );
  }

  return (
    <section id="kampanye" className="scroll-mt-20 bg-muted py-16 lg:py-24">
      <div className="page-container space-y-6">
        <HomeSectionHead eyebrow={copy.home.campaignsEyebrow} title={copy.home.campaignsHeading} />
        {body()}
      </div>
    </section>
  );
}

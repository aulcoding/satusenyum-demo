import { createFileRoute } from "@tanstack/react-router";
import { FUND_ORDER } from "@/components/home/fund-icons";
import { HomeCampaigns, type CampaignList } from "@/components/home/HomeCampaigns";
import { HomeClosing } from "@/components/home/HomeClosing";
import { HomeFeatured } from "@/components/home/HomeFeatured";
import { HomeFundTypes } from "@/components/home/HomeFundTypes";
import { HomeHero } from "@/components/home/HomeHero";
import { HomeImpact } from "@/components/home/HomeImpact";
import { HomePrograms } from "@/components/home/HomePrograms";
import { HomeUpdates } from "@/components/home/HomeUpdates";
import { useOpenCampaigns } from "@/services/campaigns";
import type { CampaignFundType } from "@/services/generated/api.schemas";

// The newest three of every open campaign: the hero's photos and the featured section.
const FEATURED = 3;

function fundTypeOf(value: unknown) {
  return FUND_ORDER.find((type) => type === value);
}

function HomePage() {
  const { jenis } = Route.useSearch();
  const everything = useOpenCampaigns();
  const chosen = useOpenCampaigns(jenis);
  // The same query when no type is chosen, so the list is fetched once.
  const everyone = everything.data?.pages.flatMap((page) => page.data) ?? [];
  const featured = everyone.slice(0, FEATURED);

  function list(): CampaignList {
    // Under "Semua" the featured three are not repeated in the row.
    const chosenRows = chosen.data?.pages.flatMap((page) => page.data) ?? [];
    let rows = chosenRows;
    // Under "Semua" the featured three are not repeated, unless that would leave the row empty.
    if (!jenis && chosenRows.length > FEATURED) rows = chosenRows.slice(FEATURED);

    return {
      rows,
      nothingOpen: !everything.isPending && !everything.isError && everyone.length === 0,
      pending: everything.isPending,
      rowPending: chosen.isPending,
      // A failure with cards already on screen (a page that would not load, a refocus refetch)
      // must not wipe them: only a list that never loaded is an error.
      failed: (everything.isError && !everything.data) || (chosen.isError && !chosen.data),
      hasMore: Boolean(chosen.hasNextPage),
      loadingMore: chosen.isFetchingNextPage,
      loadMore() {
        if (chosen.isFetchingNextPage) return;
        chosen.fetchNextPage();
      },
      retry() {
        if (everything.isError) everything.refetch();
        if (chosen.isError && jenis) chosen.refetch();
      },
    };
  }

  return (
    <>
      <HomeHero photos={featured} />
      <HomeFeatured campaigns={featured} loading={everything.isPending} />
      <HomePrograms />
      <HomeFundTypes />
      <HomeCampaigns list={list()} type={jenis} />
      <HomeUpdates />
      <HomeImpact />
      <HomeClosing photo={featured[0]} />
    </>
  );
}

export const Route = createFileRoute("/_public/")({
  // `jenis`, the fund type the campaigns row is filtered to; any other value is no filter.
  validateSearch: (search: Record<string, unknown>): { jenis?: CampaignFundType } => ({
    jenis: fundTypeOf(search.jenis),
  }),
  component: HomePage,
});

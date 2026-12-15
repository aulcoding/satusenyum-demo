import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { copy } from "@/lib/copy";
import { wibDate } from "@/lib/wib";
import type { FeedUpdate } from "@/services/generated/api.schemas";
import { useListUpdates } from "@/services/generated/campaigns/campaigns";
import { HomeSectionHead } from "./HomeSectionHead";
import { arrowNudge, rowItem, rowScroller } from "./rows";

function UpdateCard({ update }: { update: FeedUpdate }) {
  const photo = update.photo_urls[0];

  return (
    <Link
      to="/kampanye/$slug"
      params={{ slug: update.campaign_slug }}
      className="group flex h-full flex-col gap-3"
    >
      <div className="overflow-hidden rounded-xl">
        <div className="relative flex aspect-[16/10] items-center justify-center bg-gradient-to-br from-muted to-secondary transition-transform duration-[600ms] ease-out group-hover:scale-[1.04]">
          {photo && (
            <img
              src={photo}
              alt={copy.home.updatePhoto(update.campaign_title)}
              className="size-full object-cover"
            />
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="line-clamp-1 rounded-full bg-accent px-3 py-1 text-small font-semibold text-accent-foreground">
          {update.campaign_title}
        </span>
        <span className="text-small text-muted-foreground">{wibDate(update.created_at)}</span>
      </div>
      <p className="line-clamp-3 text-body text-foreground">{update.body}</p>
      <span className="mt-auto inline-flex items-center gap-1.5 text-body font-semibold text-primary">
        {copy.home.readUpdate}
        <ArrowRight size={18} strokeWidth={1.75} className={arrowNudge} aria-hidden />
      </span>
    </Link>
  );
}

/** The latest field updates across campaigns. Left out, with no message, while loading, when it failed or when there is none. */
export function HomeUpdates() {
  const updates = useListUpdates();
  const rows = updates.data?.data ?? [];
  if (rows.length === 0) return null;

  return (
    <section className="py-16 lg:py-24">
      <div className="page-container space-y-6">
        <HomeSectionHead eyebrow={copy.home.updatesEyebrow} title={copy.home.updatesHeading} />
        <ul className={rowScroller}>
          {rows.map((update) => (
            <li key={update.id} className={rowItem}>
              <UpdateCard update={update} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

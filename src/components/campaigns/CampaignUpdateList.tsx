import { AlertCircle } from "lucide-react";
import type { ReactNode } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { copy } from "@/lib/copy";
import { cn } from "@/lib/utils";
import { wibDate } from "@/lib/wib";
import { useCampaignUpdates } from "@/services/campaign-updates";

type CampaignUpdateListProps = {
  slug: string;
  /** What shows when the campaign has no update yet; the public page and the admin's differ. */
  none: ReactNode;
  /** The admin's list is tighter, with three photos to a row instead of two. */
  compact?: boolean;
};

/** A campaign's updates, newest first: when, the text, the photos. */
export function CampaignUpdateList({ slug, none, compact }: CampaignUpdateListProps) {
  const updates = useCampaignUpdates(slug);
  const rows = updates.data?.pages.flatMap((page) => page.data) ?? [];

  if (updates.isPending) return <Skeleton className="h-32 rounded-lg" aria-label={copy.loading} />;
  // A failed "load more" keeps the rows already read: only an empty list has nothing to show.
  if (updates.isError && rows.length === 0) {
    return (
      <Alert variant="destructive">
        <AlertCircle strokeWidth={1.75} aria-hidden /> {copy.updates.error}
      </Alert>
    );
  }
  if (rows.length === 0) return none;

  return (
    <>
      <ol className={cn("space-y-4", compact && "space-y-3")}>
        {rows.map((update) => (
          <li key={update.id} className="space-y-2 rounded-lg border border-border bg-card p-4">
            <p className="text-small text-muted-foreground">{wibDate(update.created_at)}</p>
            <p className="text-body whitespace-pre-line text-foreground">{update.body}</p>
            {update.photo_urls.length > 0 && (
              <ul className={cn("grid grid-cols-2 gap-2", compact && "grid-cols-3")}>
                {update.photo_urls.map((url) => (
                  <li key={url}>
                    {/* The text carries the meaning; the photos add to it. */}
                    <img
                      src={url}
                      alt=""
                      className="aspect-[4/3] w-full rounded-md object-cover"
                      loading="lazy"
                    />
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
      {updates.hasNextPage && (
        <Button
          variant="outline"
          className="mt-4 w-full"
          disabled={updates.isFetchingNextPage}
          onClick={() => updates.fetchNextPage()}
        >
          {copy.home.more}
        </Button>
      )}
      {updates.isError && (
        <Alert variant="destructive" className="mt-4">
          <AlertCircle strokeWidth={1.75} aria-hidden /> {copy.updates.error}
        </Alert>
      )}
    </>
  );
}

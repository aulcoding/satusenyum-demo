import { ImageIcon } from "lucide-react";
import { copy } from "@/lib/copy";
import { cn } from "@/lib/utils";

/** The cover photo, or a quiet tinted block while a campaign has none. */
export function CampaignCover({
  url,
  title,
  decorative = false,
  className,
}: {
  url: string | null;
  title: string;
  /** The same cover shows again nearby (the hero's backdrop): no alt text, no repeat. */
  decorative?: boolean;
  className?: string;
}) {
  let altText = "";
  if (!decorative) altText = copy.coverAlt(title);

  if (url) {
    return <img src={url} alt={altText} className={cn("object-cover", className)} />;
  }

  return (
    <div
      className={cn(
        "flex items-center justify-center bg-gradient-to-br from-muted to-secondary",
        className,
      )}
    >
      <ImageIcon className="text-muted-foreground" size={28} strokeWidth={1.5} aria-hidden />
      {!decorative && <span className="sr-only">{copy.coverAlt(title)}</span>}
    </div>
  );
}

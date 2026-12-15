import { useEffect, useState } from "react";
import { Progress } from "@/components/ui/progress";
import { copy } from "@/lib/copy";
import { raisedLine, rupiah } from "@/lib/rupiah";
import { cn } from "@/lib/utils";

/** "Terkumpul Rp… dari Rp…", the words that sit beside every progress bar. */
export function CampaignRaised({
  raised,
  target,
  onDark = false,
}: {
  raised: number;
  target: number;
  onDark?: boolean;
}) {
  return (
    <p
      className={cn(
        "tabular text-small",
        !onDark && "text-muted-foreground",
        onDark && "text-inverse-muted-foreground",
      )}
    >
      {copy.raised.collected}{" "}
      <span
        className={cn(
          "font-semibold",
          !onDark && "text-foreground",
          onDark && "text-inverse-foreground",
        )}
      >
        {rupiah(raised)}
      </span>{" "}
      {copy.raised.of} {rupiah(target)}
    </p>
  );
}

/**
 * The signature bar (DESIGN.md §5): stops at 100% while the figure keeps
 * counting, and always sits beside the same numbers in words. `thin` is the
 * home page's 6px bar; `onDark` the one on the deep green.
 */
export function CampaignProgress({
  raised,
  target,
  thin = false,
  onDark = false,
}: {
  raised: number;
  target: number;
  thin?: boolean;
  onDark?: boolean;
}) {
  const percent = Math.min(100, Math.round((raised / target) * 100));
  // Starts at 0 and fills once on first view; under reduced motion globals.css
  // makes the duration instant, so the final width shows at once.
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(percent));
    return () => cancelAnimationFrame(frame);
  }, [percent]);

  return (
    <div className="space-y-2">
      <Progress
        value={shown}
        aria-label={raisedLine(raised, target)}
        className={cn(thin && "h-1.5", onDark && "bg-inverse-foreground/20")}
        indicatorClassName={cn(onDark && "bg-brand-glow")}
      />
      <CampaignRaised raised={raised} target={target} onDark={onDark} />
    </div>
  );
}

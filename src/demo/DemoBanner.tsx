import { RotateCcw } from "lucide-react";
import { queryClient } from "@/lib/query-client";
import { reset } from "./db";

/** The demo build's reminder: what is shown is kept in this browser only, and a way to start over. */
export function DemoBanner() {
  function startOver() {
    reset();
    queryClient.clear();
    window.location.assign(import.meta.env.BASE_URL);
  }

  return (
    <div className="fixed right-3 bottom-3 z-50 flex items-center gap-2 rounded-full border border-border bg-card/95 py-1.5 pr-1.5 pl-4 text-small text-muted-foreground shadow-overlay backdrop-blur">
      <span>Versi demo · data tersimpan di browser ini</span>
      <button
        type="button"
        onClick={startOver}
        className="inline-flex h-8 items-center gap-1.5 rounded-full bg-muted px-3 font-medium text-foreground hover:bg-accent"
      >
        <RotateCcw size={14} strokeWidth={1.75} aria-hidden /> Reset
      </button>
    </div>
  );
}

import { PanelRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { actions, type Action } from "./data";

const tone: Record<Action["tone"], string> = {
  info: "bg-accent text-accent-foreground",
  warning: "bg-secondary text-secondary-foreground",
  neutral: "bg-muted text-foreground",
};

/** "Perlu tindakan": what is waiting on the team, each with the one verb that clears it. */
export function ActionPanel() {
  const total = actions.reduce((all, action) => all + action.count, 0);

  return (
    <aside className="shrink-0 border-t border-border bg-muted/60 p-5 lg:sticky lg:top-0 lg:h-svh lg:w-[300px] lg:overflow-y-auto lg:border-t-0 lg:border-l">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-display text-subtitle font-bold">
          Perlu tindakan
          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-inverse px-1.5 text-small font-semibold text-inverse-foreground">
            {total}
          </span>
        </h2>
        <span
          className="hidden size-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground lg:inline-flex"
          aria-hidden
        >
          <PanelRight size={18} strokeWidth={1.75} />
        </span>
      </div>
      <p className="mt-1 text-small text-muted-foreground">Semua yang menunggu tindakan tim</p>
      <ul className="mt-4 space-y-3">
        {actions.map((action) => (
          <li
            key={action.title}
            className="flex items-start gap-3 rounded-xl border border-border bg-card p-3"
          >
            <span
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-lg text-small font-bold",
                tone[action.tone],
              )}
            >
              {action.count}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-small font-semibold">{action.title}</span>
              <span className="block text-small text-muted-foreground">{action.text}</span>
            </span>
            <span className="text-small font-semibold text-primary">{action.verb}</span>
          </li>
        ))}
      </ul>
    </aside>
  );
}

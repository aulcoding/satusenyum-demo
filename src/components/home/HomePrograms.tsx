import { BookOpen, Globe2, HandHeart, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { copy } from "@/lib/copy";
import { reducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { HomeSectionHead } from "./HomeSectionHead";

const PROGRAM_ICON: LucideIcon[] = [BookOpen, HandHeart, Globe2];

/**
 * The three programs as numbered lines. The line nearest the middle of the screen is lit, the
 * others dimmed. Reduced motion: every line lit.
 */
export function HomePrograms() {
  const lines = useRef<(HTMLLIElement | null)[]>([]);
  const [lit, setLit] = useState(0);
  const still = reducedMotion();

  useEffect(() => {
    if (still) return;
    function litNearestMiddle() {
      const middle = window.innerHeight / 2;
      let best = 0;
      let bestDistance = Infinity;
      lines.current.forEach((node, position) => {
        if (!node) return;
        const box = node.getBoundingClientRect();
        const distance = Math.abs(box.top + box.height / 2 - middle);
        if (distance >= bestDistance) return;
        best = position;
        bestDistance = distance;
      });
      setLit(best);
    }
    litNearestMiddle();
    window.addEventListener("scroll", litNearestMiddle, { passive: true });

    return () => window.removeEventListener("scroll", litNearestMiddle);
  }, [still]);

  return (
    <section className="bg-muted py-16 lg:py-24">
      <div className="page-container page-grid gap-y-8">
        <div className="col-span-full lg:col-span-5">
          <HomeSectionHead
            eyebrow={copy.home.programsEyebrow}
            title={
              <>
                {copy.home.programsHeading[0]}
                <br />
                <span className="text-primary">{copy.home.programsHeading[1]}</span>
              </>
            }
          />
        </div>
        <ol className="col-span-full border-b border-border lg:col-span-7">
          {copy.home.programs.map((program, position) => {
            const Icon = PROGRAM_ICON[position];
            const on = still || position === lit;

            return (
              <li
                key={program}
                ref={(node) => {
                  lines.current[position] = node;
                }}
                className={cn(
                  "flex items-center gap-5 border-t border-border py-7 transition-opacity duration-(--duration-reveal) ease-out",
                  on && "opacity-100",
                  !on && "opacity-60",
                )}
              >
                <span className="tabular w-6 text-small font-semibold text-muted-foreground">
                  {String(position + 1).padStart(2, "0")}
                </span>
                <span
                  className={cn(
                    "flex size-11 shrink-0 items-center justify-center rounded-full transition-colors duration-(--duration-reveal)",
                    on && "bg-primary text-primary-foreground",
                    !on && "bg-card text-muted-foreground",
                  )}
                >
                  <Icon size={20} strokeWidth={1.75} aria-hidden />
                </span>
                <span className="font-display text-title font-bold text-foreground">{program}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

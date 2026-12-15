import { useEffect, useState } from "react";
import { reducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Each word lifts .45em and straightens from 2°, 90ms apart after 150ms (DESIGN.md §5 motion).
 * A hidden-from-sight copy carries the whole line for screen readers; reduced motion shows it at once.
 */
export function WordRise({ text }: { text: string }) {
  const [up, setUp] = useState(reducedMotion);

  useEffect(() => {
    if (up) return;
    // Two frames: the hidden state must paint once, or there is nothing to transition from.
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setUp(true)));

    return () => cancelAnimationFrame(frame);
  }, [up]);

  return (
    <span>
      <span className="sr-only">{text}</span>
      {text.split(" ").map((word, index) => (
        <span
          key={word}
          aria-hidden
          className="inline-block overflow-hidden pb-[0.08em] align-bottom"
        >
          <span
            className={cn(
              "inline-block transition-[translate,rotate,opacity] duration-(--duration-hero) ease-out",
              up && "translate-y-0 rotate-0 opacity-100",
              !up && "translate-y-[0.45em] rotate-2 opacity-0",
            )}
            style={{ transitionDelay: `calc(150ms + var(--stagger-word) * ${index})` }}
          >
            {word}&nbsp;
          </span>
        </span>
      ))}
    </span>
  );
}

import { useEffect, useRef, useState, type ReactNode } from "react";
import { reducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Rises 20px and fades in once, when 12% of it is on screen (DESIGN.md §5 motion).
 * `step` staggers siblings. Under reduced motion it is shown at once.
 */
export function Reveal({
  children,
  step = 0,
  className,
}: {
  children: ReactNode;
  step?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(reducedMotion);

  useEffect(() => {
    const node = ref.current;
    if (!node || shown) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setShown(true);
        observer.disconnect();
      },
      { threshold: 0.12 },
    );
    observer.observe(node);

    return () => observer.disconnect();
  }, [shown]);

  // `translate`, not `transform`: Tailwind v4's translate utilities set the separate property.
  return (
    <div
      ref={ref}
      className={cn(
        "transition-[opacity,translate] duration-(--duration-reveal) ease-out",
        shown && "translate-y-0 opacity-100",
        !shown && "translate-y-(--reveal-distance) opacity-0",
        className,
      )}
      style={{ transitionDelay: `calc(var(--stagger-reveal) * ${step})` }}
    >
      {children}
    </div>
  );
}

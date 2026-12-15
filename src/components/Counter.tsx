import { useEffect, useRef, useState } from "react";
import { cssMs, reducedMotion } from "@/lib/motion";

/**
 * Counts from 0 to the figure once it is half on screen (easeOutCubic). A hidden-from-sight copy holds the
 * final figure for screen readers; under reduced motion the figure is final at once.
 */
export function Counter({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [progress, setProgress] = useState(() => Number(reducedMotion()));

  useEffect(() => {
    const node = ref.current;
    if (!node || reducedMotion()) return;
    let frame = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const duration = cssMs("--duration-counter");
        const start = performance.now();
        function tick(now: number) {
          const elapsed = Math.min(1, (now - start) / duration);
          setProgress(elapsed);
          if (elapsed < 1) frame = requestAnimationFrame(tick);
        }
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.5 },
    );
    observer.observe(node);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  const shown = Math.round(value * (1 - (1 - progress) ** 3));

  return (
    <span ref={ref}>
      <span className="sr-only">{value.toLocaleString("id-ID")}</span>
      <span aria-hidden>{shown.toLocaleString("id-ID")}</span>
    </span>
  );
}

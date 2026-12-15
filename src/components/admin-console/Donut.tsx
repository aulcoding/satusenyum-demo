import type { Slice } from "./data";

const SIZE = 200;
const STROKE = 26;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const GAP = 3;

/** A ring of slices, each as long as its share of the total, with the total in the middle. */
export function Donut({
  slices,
  total,
  caption,
  detail,
}: {
  slices: Slice[];
  total: string;
  caption: string;
  detail: string;
}) {
  const sum = slices.reduce((all, slice) => all + slice.amount, 0);
  const arcs = slices.map((slice, index) => ({
    slice,
    length: (slice.amount / sum) * CIRCUMFERENCE,
    start:
      (slices.slice(0, index).reduce((all, before) => all + before.amount, 0) / sum) *
      CIRCUMFERENCE,
  }));

  return (
    <div className="relative size-[200px] shrink-0">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="size-full -rotate-90" aria-hidden>
        {arcs.map(({ slice, length, start }) => (
          <circle
            key={slice.id}
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke={slice.color}
            strokeWidth={STROKE}
            strokeDasharray={`${Math.max(length - GAP, 0)} ${CIRCUMFERENCE}`}
            strokeDashoffset={-start}
          />
        ))}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-small text-muted-foreground">{caption}</span>
        <span className="tabular font-display text-subtitle font-bold">{total}</span>
        <span className="text-small text-muted-foreground">{detail}</span>
      </div>
    </div>
  );
}

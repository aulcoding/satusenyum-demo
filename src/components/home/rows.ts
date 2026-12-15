/**
 * A row of cards: sideways with a snap on phones and tablets, three across from lg on the
 * layout grid (DESIGN.md §5 Layout grid). `relative` keeps the screen-reader-only spans inside it.
 */
export const rowScroller =
  "relative -mx-(--grid-margin) flex snap-x snap-mandatory scroll-px-(--grid-margin) gap-3 overflow-x-auto px-(--grid-margin) pb-4 [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-(--grid-gutter) lg:gap-y-8 lg:overflow-visible lg:px-0";

/** The arrow beside a link: nudges right when the group is hovered. */
export const arrowNudge =
  "transition-transform duration-250 ease-snappy group-hover:translate-x-0.5";

/** One card in a `rowScroller`: 80% of a phone, a third of the row on lg. */
export const rowItem = "w-[80%] max-w-[320px] shrink-0 snap-start lg:w-auto lg:max-w-none";

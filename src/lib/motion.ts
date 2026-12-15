/** The OS asks for less movement: every animation shows its end state at once. */
export function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** A duration token such as `--duration-counter`, in ms, read at run time so no number is retyped. */
export function cssMs(name: string) {
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;
}

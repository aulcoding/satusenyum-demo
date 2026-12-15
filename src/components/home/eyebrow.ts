import { cn } from "@/lib/utils";

/** The small uppercase line above a heading; light text on a dark section. */
export function eyebrowClass(onDark = false) {
  return cn(
    "text-eyebrow font-semibold uppercase",
    !onDark && "text-primary",
    onDark && "text-brand-glow",
  );
}

import type { ReactNode } from "react";
import { Reveal } from "@/components/Reveal";
import { eyebrowClass } from "./eyebrow";

/** A section's eyebrow, heading and optional line, rising in as it enters. */
export function HomeSectionHead({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  children?: ReactNode;
}) {
  return (
    <Reveal className="space-y-3">
      <p className={eyebrowClass()}>{eyebrow}</p>
      <h2 className="font-display text-headline font-bold text-foreground">{title}</h2>
      {children}
    </Reveal>
  );
}

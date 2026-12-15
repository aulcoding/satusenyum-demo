import mark from "@/assets/brand/mark-96.webp";
import { cn } from "@/lib/utils";

/**
 * The header lockup (DESIGN.md §5): the logo's mark beside "AL HIJRAH" over "PEDULI".
 * Real text, so it stays sharp; in the dark the mark sits on a light tile because its
 * dark-green hand vanishes on the dark ground.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <span
      role="img"
      aria-label="Alhijrah Peduli"
      className={cn("inline-flex items-center gap-2", className)}
    >
      <img src={mark} alt="" className="h-10 w-auto dark:rounded-md dark:bg-white dark:p-1" />
      <span
        aria-hidden
        className="flex flex-col font-display text-[17px] leading-[1.05] font-extrabold tracking-tight uppercase"
      >
        <span className="text-primary">Al Hijrah</span>
        <span className="text-brand-gold">Peduli</span>
      </span>
    </span>
  );
}

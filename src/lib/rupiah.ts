import { copy } from "@/lib/copy";

/**
 * Rupiah as DESIGN.md §3 writes them: "Rp1.250.000", no space, no decimals.
 * Intl's own currency style puts a space after "Rp", so the digits are
 * formatted alone and prefixed.
 */
export function rupiah(amount: number) {
  return `Rp${amount.toLocaleString("id-ID")}`;
}

/** "Terkumpul Rp… dari Rp…", the words that always sit beside the progress bar. */
export function raisedLine(raised: number, target: number) {
  return `${copy.raised.collected} ${rupiah(raised)} ${copy.raised.of} ${rupiah(target)}`;
}

/** Digits typed into a rupiah field, as a number; "75.000.000" is 75000000. */
export function parseRupiah(typed: string) {
  const digits = typed.replace(/\D/g, "");
  if (digits === "") return 0;

  return Number(digits);
}

/**
 * "Rp100.427". When `marked`, its last three digits (the unique code) sit in a box,
 * weight as well as colour, so the mark never rests on colour alone. Mark only when
 * the amount ends in 000: otherwise the last three digits are not the code.
 */
export function DonationTotal({ amount, marked }: { amount: number; marked: boolean }) {
  const digits = amount.toLocaleString("id-ID");
  if (!marked) {
    return (
      <span className="tabular font-display text-display font-bold text-foreground">
        Rp{digits}
      </span>
    );
  }

  return (
    <span className="tabular font-display text-display font-bold text-foreground">
      Rp{digits.slice(0, -3)}
      <span className="rounded-md bg-accent px-1 text-accent-foreground ring-1 ring-primary/40">
        {digits.slice(-3)}
      </span>
    </span>
  );
}

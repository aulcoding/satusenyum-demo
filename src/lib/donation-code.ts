/** The last three digits are the code only when the amount ends in 000 (the user, 003). */
export function codeMarked(amount: number) {
  return amount % 1000 === 0;
}

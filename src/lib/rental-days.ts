// Pure, dependency-free so both the booking server action (authoritative)
// and the booking card's client-side price preview can import it.
//
// Rental days are inclusive of both start and end date (renting "the 1st to
// the 3rd" is 3 days of use), floored at the listing's minimum.
export function computeRentalDays(
  startDate: string,
  endDate: string,
  minRentalDays: number,
): number {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const days = Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
  return Math.max(days, minRentalDays);
}

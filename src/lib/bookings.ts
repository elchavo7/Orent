import { and, eq, gte, inArray, lte, ne } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { bookings, listings } from "@/lib/schema";

// Statuses that represent a booking still "in flight" toward, or already at,
// a confirmed rental. We block overlapping requests against all of these
// (not just `confirmed`) because an `approved` booking hasn't finished its
// capture+hold yet — if we only blocked `confirmed`, two renters could both
// get approved for the same dates before either one reaches `confirmed`.
// `picked_up`/`returned` are included too since the item is physically out
// for those dates either way.
export const BLOCKING_BOOKING_STATUSES = [
  "approved",
  "confirmed",
  "picked_up",
  "returned",
] as const;

// Known limitation: this is an application-level check-then-write, not a DB
// constraint (see CLAUDE.md / implementation plan — deliberately out of
// scope). There's a small race window between this check and the caller's
// insert/update where two concurrent requests could both pass. Acceptable at
// pilot volume; a Postgres exclusion constraint would close it if it ever
// becomes a real problem.
export async function hasOverlappingBooking(
  db: ReturnType<typeof getDb>,
  params: {
    listingId: string;
    startDate: string;
    endDate: string;
    excludeBookingId?: string;
  },
): Promise<boolean> {
  const conditions = [
    eq(bookings.listingId, params.listingId),
    inArray(bookings.status, BLOCKING_BOOKING_STATUSES),
    lte(bookings.startDate, params.endDate),
    gte(bookings.endDate, params.startDate),
  ];
  if (params.excludeBookingId) {
    conditions.push(ne(bookings.id, params.excludeBookingId));
  }

  const rows = await db
    .select({ id: bookings.id })
    .from(bookings)
    .where(and(...conditions))
    .limit(1);
  return rows.length > 0;
}

// Shared loader for the pickup/return/dispute lifecycle (src/lib/booking-lifecycle.ts,
// src/lib/claim-window.ts, src/app/admin/disputes) — one place for the
// booking+listing-owner join those all need.
export async function loadBookingDetail(bookingId: string) {
  const db = getDb();
  const [row] = await db
    .select({
      id: bookings.id,
      status: bookings.status,
      renterId: bookings.renterId,
      listingOwnerId: listings.ownerId,
      endDate: bookings.endDate,
      rentalFee: bookings.rentalFee,
      depositAmount: bookings.depositAmount,
      commissionRateSnapshot: bookings.commissionRateSnapshot,
      depositHoldId: bookings.depositHoldId,
      returnedAt: bookings.returnedAt,
    })
    .from(bookings)
    .innerJoin(listings, eq(bookings.listingId, listings.id))
    .where(eq(bookings.id, bookingId))
    .limit(1);
  return row ?? null;
}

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

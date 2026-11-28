"use server";

import { eq } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { requirePhoneVerified } from "@/lib/auth/guards";
import { hasOverlappingBooking } from "@/lib/bookings";
import { computeRentalDays } from "@/lib/rental-days";
import { getDb } from "@/lib/db";
import { bookings, listings } from "@/lib/schema";
import { notifyBookingEvent } from "@/lib/notifications";
import { createClient } from "@/lib/supabase/server";

type Result = { ok: true; id: string } | { ok: false; error: string };

// Creates a `requested` booking — no charge yet (capture/hold happen at
// approval, see src/app/bookings/actions.ts). rental_fee and deposit_amount
// are derived from the listing and dates, which are both already known at
// request time, so we store them now rather than leaving the NOT NULL
// columns at a placeholder; only commission_rate_snapshot waits for
// approval, since that's the one value that can legitimately change between
// request and approval.
export async function requestBooking(input: {
  listingId: string;
  startDate: string;
  endDate: string;
}): Promise<Result> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const t = await getTranslations("bookingRequest");
  const tCommon = await getTranslations("common.errors");
  if (!user) return { ok: false, error: tCommon("reauth") };

  const verified = await requirePhoneVerified(user.id);
  if (!verified) return { ok: false, error: t("errors.verifyPhone") };

  const { startDate, endDate } = input;
  if (!startDate || !endDate) return { ok: false, error: t("errors.missingDates") };
  if (new Date(endDate) < new Date(startDate)) {
    return { ok: false, error: t("errors.endBeforeStart") };
  }

  const db = getDb();
  const [listing] = await db
    .select({
      id: listings.id,
      ownerId: listings.ownerId,
      status: listings.status,
      pricePerDay: listings.pricePerDay,
      minRentalDays: listings.minRentalDays,
      depositAmount: listings.depositAmount,
    })
    .from(listings)
    .where(eq(listings.id, input.listingId))
    .limit(1);
  if (!listing || listing.status !== "published") {
    return { ok: false, error: tCommon("listingNotFound") };
  }
  if (listing.ownerId === user.id) {
    return { ok: false, error: t("errors.ownListing") };
  }

  if (await hasOverlappingBooking(db, { listingId: listing.id, startDate, endDate })) {
    return { ok: false, error: t("errors.datesTaken") };
  }

  const days = computeRentalDays(startDate, endDate, listing.minRentalDays);
  const rentalFee = (Number(listing.pricePerDay) * days).toFixed(2);

  const [inserted] = await db
    .insert(bookings)
    .values({
      listingId: listing.id,
      renterId: user.id,
      status: "requested",
      startDate,
      endDate,
      rentalFee,
      depositAmount: listing.depositAmount,
    })
    .returning({ id: bookings.id });

  await notifyBookingEvent("booking_requested", inserted.id);
  return { ok: true, id: inserted.id };
}

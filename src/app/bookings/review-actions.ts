"use server";

import { and, eq } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { getDb } from "@/lib/db";
import { bookings, listings, reviews } from "@/lib/schema";
import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };

// Both sides of a completed booking review the *other* party — targetId is
// always derived from the booking (renter <-> listing owner), never trusted
// from the client.
export async function submitReview(
  bookingId: string,
  rating: number,
  comment: string,
): Promise<Result> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const tCommon = await getTranslations("common.errors");
  const t = await getTranslations("bookings.review.errors");
  if (!user) return { ok: false, error: tCommon("reauth") };

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { ok: false, error: t("invalidRating") };
  }

  const db = getDb();
  const [booking] = await db
    .select({
      status: bookings.status,
      renterId: bookings.renterId,
      listingOwnerId: listings.ownerId,
    })
    .from(bookings)
    .innerJoin(listings, eq(bookings.listingId, listings.id))
    .where(eq(bookings.id, bookingId))
    .limit(1);
  if (!booking) return { ok: false, error: tCommon("bookingNotFound") };
  if (booking.status !== "completed") {
    return { ok: false, error: t("notCompleted") };
  }

  let targetId: string;
  if (booking.renterId === user.id) {
    targetId = booking.listingOwnerId;
  } else if (booking.listingOwnerId === user.id) {
    targetId = booking.renterId;
  } else {
    return { ok: false, error: tCommon("bookingNotFound") };
  }

  const [existing] = await db
    .select({ id: reviews.id })
    .from(reviews)
    .where(and(eq(reviews.bookingId, bookingId), eq(reviews.authorId, user.id)))
    .limit(1);
  if (existing) return { ok: false, error: t("alreadySubmitted") };

  await db.insert(reviews).values({
    bookingId,
    authorId: user.id,
    targetId,
    rating,
    comment: comment.trim() || null,
  });

  return { ok: true };
}

"use server";

import { and, eq } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import {
  confirmPickup as confirmPickupCore,
  confirmReturn as confirmReturnCore,
  fileDamageClaim as fileDamageClaimCore,
  flagLateReturn as flagLateReturnCore,
} from "@/lib/booking-lifecycle";
import { hasOverlappingBooking } from "@/lib/bookings";
import { getDb } from "@/lib/db";
import { notifyBookingEvent } from "@/lib/notifications";
import { getPaymentProvider } from "@/lib/payments";
import { bookingEvents, bookings, listings, settings } from "@/lib/schema";
import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };

// Phase 7 pickup/return/claim actions are thin auth wrappers over
// src/lib/booking-lifecycle.ts — the actual logic lives there, callable
// without a request context (see that file's header comment for why).
async function currentUserId(): Promise<string | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user?.id ?? null;
}

export async function confirmPickup(bookingId: string, photoPath?: string): Promise<Result> {
  const userId = await currentUserId();
  if (!userId) return { ok: false, error: await reauthError() };
  return confirmPickupCore(bookingId, userId, photoPath);
}

export async function confirmReturn(bookingId: string, photoPath?: string): Promise<Result> {
  const userId = await currentUserId();
  if (!userId) return { ok: false, error: await reauthError() };
  return confirmReturnCore(bookingId, userId, photoPath);
}

export async function fileDamageClaim(
  bookingId: string,
  photoPath: string,
  notes: string,
): Promise<Result> {
  const userId = await currentUserId();
  if (!userId) return { ok: false, error: await reauthError() };
  return fileDamageClaimCore(bookingId, userId, photoPath, notes);
}

export async function flagLateReturn(bookingId: string, notes?: string): Promise<Result> {
  const userId = await currentUserId();
  if (!userId) return { ok: false, error: await reauthError() };
  return flagLateReturnCore(bookingId, userId, notes);
}

async function reauthError(): Promise<string> {
  const t = await getTranslations("common.errors");
  return t("reauth");
}

async function loadOwnedBooking(bookingId: string, ownerId: string) {
  const db = getDb();
  const [row] = await db
    .select({
      id: bookings.id,
      status: bookings.status,
      listingId: bookings.listingId,
      startDate: bookings.startDate,
      endDate: bookings.endDate,
      rentalFee: bookings.rentalFee,
      depositAmount: bookings.depositAmount,
      listingOwnerId: listings.ownerId,
    })
    .from(bookings)
    .innerJoin(listings, eq(bookings.listingId, listings.id))
    .where(eq(bookings.id, bookingId))
    .limit(1);
  if (!row || row.listingOwnerId !== ownerId) return null;
  return row;
}

// Loads a booking regardless of the caller's role — cancellation needs it
// from both the renter side and the lessor side, so each cancel action loads
// once here and checks whichever id (renterId / listingOwnerId) applies to
// it, instead of two near-duplicate owner-scoped loaders.
async function loadBooking(bookingId: string) {
  const db = getDb();
  const [row] = await db
    .select({
      id: bookings.id,
      status: bookings.status,
      listingId: bookings.listingId,
      renterId: bookings.renterId,
      startDate: bookings.startDate,
      rentalFee: bookings.rentalFee,
      paymentTransactionId: bookings.paymentTransactionId,
      depositHoldId: bookings.depositHoldId,
      listingOwnerId: listings.ownerId,
    })
    .from(bookings)
    .innerJoin(listings, eq(bookings.listingId, listings.id))
    .where(eq(bookings.id, bookingId))
    .limit(1);
  return row ?? null;
}

// Approval flow: requested -> approved (own write, commission snapshotted)
// -> capture rental fee -> hold deposit -> approved -> confirmed (own
// write). If capture or hold fails, the booking is left at `approved`
// (not confirmed, not rejected) and the failure is surfaced — no automatic
// retry/rollback, that's out of this phase's scope.
export async function approveBooking(bookingId: string): Promise<Result> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const tCommon = await getTranslations("common.errors");
  const t = await getTranslations("bookings.errors");
  if (!user) return { ok: false, error: tCommon("reauth") };

  const db = getDb();
  const booking = await loadOwnedBooking(bookingId, user.id);
  if (!booking) return { ok: false, error: tCommon("bookingNotFound") };
  if (booking.status !== "requested") {
    return { ok: false, error: t("cannotApprove") };
  }

  // Re-check availability: another request for overlapping dates may have
  // been approved after this one was submitted.
  const overlap = await hasOverlappingBooking(db, {
    listingId: booking.listingId,
    startDate: booking.startDate,
    endDate: booking.endDate,
    excludeBookingId: booking.id,
  });
  if (overlap) {
    return { ok: false, error: t("datesTakenByOther") };
  }

  const [settingsRow] = await db
    .select({ commissionRate: settings.commissionRate })
    .from(settings)
    .where(eq(settings.id, 1))
    .limit(1);
  const commissionRate = settingsRow?.commissionRate ?? "12";

  const approvedWrite = await db
    .update(bookings)
    .set({ status: "approved", commissionRateSnapshot: commissionRate })
    .where(and(eq(bookings.id, booking.id), eq(bookings.status, "requested")))
    .returning({ id: bookings.id });
  if (approvedWrite.length === 0) {
    return { ok: false, error: t("cannotApprove") };
  }

  const provider = await getPaymentProvider();
  const rentalFeeCents = Math.round(Number(booking.rentalFee) * 100);
  const depositCents = Math.round(Number(booking.depositAmount) * 100);

  const captureResult = await provider.capture({
    bookingId: booking.id,
    amountCents: rentalFeeCents,
  });
  if (!captureResult.success) {
    return { ok: false, error: t("captureFailed", { reason: captureResult.failureReason ?? "unknown" }) };
  }

  let depositHoldId: string | null = null;
  if (depositCents > 0) {
    const holdResult = await provider.hold({ bookingId: booking.id, amountCents: depositCents });
    if (!holdResult.success) {
      return { ok: false, error: t("holdFailed", { reason: holdResult.failureReason ?? "unknown" }) };
    }
    depositHoldId = holdResult.holdId;
  }

  await db
    .update(bookings)
    .set({
      status: "confirmed",
      paymentTransactionId: captureResult.transactionId,
      depositHoldId,
    })
    .where(and(eq(bookings.id, booking.id), eq(bookings.status, "approved")));

  await notifyBookingEvent("booking_approved", booking.id);
  return { ok: true };
}

export async function rejectBooking(bookingId: string): Promise<Result> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const tCommon = await getTranslations("common.errors");
  const t = await getTranslations("bookings.errors");
  if (!user) return { ok: false, error: tCommon("reauth") };

  const db = getDb();
  const booking = await loadOwnedBooking(bookingId, user.id);
  if (!booking) return { ok: false, error: tCommon("bookingNotFound") };
  if (booking.status !== "requested") {
    return { ok: false, error: t("cannotReject") };
  }

  const rejectedWrite = await db
    .update(bookings)
    .set({ status: "rejected" })
    .where(and(eq(bookings.id, booking.id), eq(bookings.status, "requested")))
    .returning({ id: bookings.id });
  if (rejectedWrite.length === 0) {
    return { ok: false, error: t("cannotReject") };
  }

  await notifyBookingEvent("booking_rejected", booking.id);
  return { ok: true };
}

// Renter-initiated cancellation.
// - `requested`: free — capture/hold never ran, so this is just a status
//   write.
// - `confirmed`: refund the rental fee in full only if `now` is *more than*
//   `settings.cancellation_cutoff_hours` before `start_date` (strict —
//   landing exactly on the boundary counts as "within the cutoff", the
//   safer side given clock precision). The deposit hold is always released
//   in full either way; it's collateral for a rental that isn't happening
//   anymore, not part of the cancellation-fee logic.
export async function cancelBooking(bookingId: string): Promise<Result> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const tCommon = await getTranslations("common.errors");
  const t = await getTranslations("bookings.errors");
  if (!user) return { ok: false, error: tCommon("reauth") };

  const db = getDb();
  const booking = await loadBooking(bookingId);
  if (!booking || booking.renterId !== user.id) return { ok: false, error: tCommon("bookingNotFound") };

  if (booking.status === "requested") {
    const write = await db
      .update(bookings)
      .set({ status: "cancelled" })
      .where(and(eq(bookings.id, booking.id), eq(bookings.status, "requested")))
      .returning({ id: bookings.id });
    if (write.length === 0) {
      return { ok: false, error: t("cannotCancel") };
    }
    await notifyBookingEvent("booking_cancelled", booking.id);
    return { ok: true };
  }

  if (booking.status !== "confirmed") {
    return { ok: false, error: t("cannotCancel") };
  }

  const [settingsRow] = await db
    .select({ cutoffHours: settings.cancellationCutoffHours })
    .from(settings)
    .where(eq(settings.id, 1))
    .limit(1);
  const cutoffHours = settingsRow?.cutoffHours ?? 48;
  const cutoffBoundaryMs = new Date(booking.startDate).getTime() - cutoffHours * 3_600_000;
  const eligibleForRefund = Date.now() < cutoffBoundaryMs;

  const provider = await getPaymentProvider();

  let refundId: string | null = null;
  if (eligibleForRefund) {
    if (!booking.paymentTransactionId) {
      return { ok: false, error: t("noTransactionToRefund") };
    }
    const refundResult = await provider.refund({
      transactionId: booking.paymentTransactionId,
      amountCents: Math.round(Number(booking.rentalFee) * 100),
    });
    if (!refundResult.success) {
      return { ok: false, error: t("refundFailed", { reason: refundResult.failureReason ?? "unknown" }) };
    }
    refundId = refundResult.refundId;
  }

  if (booking.depositHoldId) {
    const releaseResult = await provider.release({ holdId: booking.depositHoldId });
    if (!releaseResult.success) {
      return { ok: false, error: t("releaseFailed", { reason: releaseResult.failureReason ?? "unknown" }) };
    }
  }

  await db
    .update(bookings)
    .set({ status: "cancelled", refundId })
    .where(and(eq(bookings.id, booking.id), eq(bookings.status, "confirmed")));

  await notifyBookingEvent("booking_cancelled", booking.id);
  return { ok: true };
}

// Lessor-initiated cancellation of an already-confirmed booking: always a
// full refund + full deposit release regardless of timing, plus a
// `booking_events` row logged against the lessor (see bookings/page.tsx for
// how that history is surfaced on their own page).
export async function cancelBookingAsLessor(bookingId: string): Promise<Result> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const tCommon = await getTranslations("common.errors");
  const t = await getTranslations("bookings.errors");
  if (!user) return { ok: false, error: tCommon("reauth") };

  const db = getDb();
  const booking = await loadBooking(bookingId);
  if (!booking || booking.listingOwnerId !== user.id) {
    return { ok: false, error: tCommon("bookingNotFound") };
  }
  if (booking.status !== "confirmed") {
    return { ok: false, error: t("cannotCancel") };
  }
  if (!booking.paymentTransactionId) {
    return { ok: false, error: t("noTransactionToRefund") };
  }

  const provider = await getPaymentProvider();

  const refundResult = await provider.refund({
    transactionId: booking.paymentTransactionId,
    amountCents: Math.round(Number(booking.rentalFee) * 100),
  });
  if (!refundResult.success) {
    return { ok: false, error: t("refundFailed", { reason: refundResult.failureReason ?? "unknown" }) };
  }

  if (booking.depositHoldId) {
    const releaseResult = await provider.release({ holdId: booking.depositHoldId });
    if (!releaseResult.success) {
      return { ok: false, error: t("releaseFailed", { reason: releaseResult.failureReason ?? "unknown" }) };
    }
  }

  const write = await db
    .update(bookings)
    .set({ status: "cancelled", refundId: refundResult.refundId })
    .where(and(eq(bookings.id, booking.id), eq(bookings.status, "confirmed")))
    .returning({ id: bookings.id });
  if (write.length === 0) {
    return { ok: false, error: t("cannotCancel") };
  }

  await db.insert(bookingEvents).values({
    bookingId: booking.id,
    type: "lessor_cancelled",
    actorId: user.id,
    notes: "ביטול הזמנה מאושרת על ידי בעל הנכס",
  });

  await notifyBookingEvent("booking_cancelled", booking.id);
  return { ok: true };
}

// Pickup/return confirmation, damage claims, late-return flags and admin
// dispute resolution — the business logic for Phase 7. Kept as plain
// functions (actorId passed in, not read from a session) rather than
// "use server" actions directly, so the server actions in
// src/app/bookings/actions.ts and src/app/admin/disputes/actions.ts stay
// thin auth wrappers and this logic is callable without a request context.
import { and, eq } from "drizzle-orm";
import { loadBookingDetail } from "@/lib/bookings";
import { getDb } from "@/lib/db";
import { notifyBookingEvent } from "@/lib/notifications";
import { getPaymentProvider } from "@/lib/payments";
import { bookingEvents, bookings, settings } from "@/lib/schema";

export type LifecycleResult = { ok: true } | { ok: false; error: string };

// Uploaded photo paths are always written under the uploader's own uid
// prefix (storage RLS enforces this on write) — reject anything else so a
// caller can't attach someone else's already-uploaded photo to their event.
function invalidPhotoPath(actorId: string, photoPath: string | undefined): boolean {
  return !!photoPath && !photoPath.startsWith(`${actorId}/`);
}

async function countBothSidesConfirmed(
  db: ReturnType<typeof getDb>,
  bookingId: string,
  type: "pickup_confirmed" | "return_confirmed",
  renterId: string,
  listingOwnerId: string,
): Promise<boolean> {
  const confirmations = await db
    .select({ actorId: bookingEvents.actorId })
    .from(bookingEvents)
    .where(and(eq(bookingEvents.bookingId, bookingId), eq(bookingEvents.type, type)));
  const confirmedBy = new Set(confirmations.map((c) => c.actorId));
  return confirmedBy.has(renterId) && confirmedBy.has(listingOwnerId);
}

// Pickup confirmation: both renter and lessor log their own
// `pickup_confirmed` event; once both exist, the booking moves to
// `picked_up`. Guards against the same actor double-confirming.
export async function confirmPickup(
  bookingId: string,
  actorId: string,
  photoPath?: string,
): Promise<LifecycleResult> {
  const booking = await loadBookingDetail(bookingId);
  if (!booking) return { ok: false, error: "הזמנה לא נמצאה" };
  if (actorId !== booking.renterId && actorId !== booking.listingOwnerId) {
    return { ok: false, error: "הזמנה לא נמצאה" };
  }
  if (booking.status !== "confirmed") {
    return { ok: false, error: "לא ניתן לאשר איסוף במצב הנוכחי" };
  }
  if (invalidPhotoPath(actorId, photoPath)) {
    return { ok: false, error: "נתיב תמונה לא תקין" };
  }

  const db = getDb();
  const existing = await db
    .select({ id: bookingEvents.id })
    .from(bookingEvents)
    .where(
      and(
        eq(bookingEvents.bookingId, bookingId),
        eq(bookingEvents.type, "pickup_confirmed"),
        eq(bookingEvents.actorId, actorId),
      ),
    )
    .limit(1);
  if (existing.length > 0) {
    return { ok: false, error: "כבר אישרת את האיסוף" };
  }

  await db.insert(bookingEvents).values({
    bookingId,
    type: "pickup_confirmed",
    actorId,
    photoUrl: photoPath ?? null,
  });
  await notifyBookingEvent("pickup_confirmed", bookingId);

  const bothConfirmed = await countBothSidesConfirmed(
    db,
    bookingId,
    "pickup_confirmed",
    booking.renterId,
    booking.listingOwnerId,
  );
  if (bothConfirmed) {
    await db
      .update(bookings)
      .set({ status: "picked_up" })
      .where(and(eq(bookings.id, bookingId), eq(bookings.status, "confirmed")));
  }

  return { ok: true };
}

// Return confirmation: same two-sided pattern as pickup, valid only from
// `picked_up`. Once both sides have confirmed, sets `returnedAt` (anchors
// the claim-window countdown) and moves to `returned`.
export async function confirmReturn(
  bookingId: string,
  actorId: string,
  photoPath?: string,
): Promise<LifecycleResult> {
  const booking = await loadBookingDetail(bookingId);
  if (!booking) return { ok: false, error: "הזמנה לא נמצאה" };
  if (actorId !== booking.renterId && actorId !== booking.listingOwnerId) {
    return { ok: false, error: "הזמנה לא נמצאה" };
  }
  if (booking.status !== "picked_up") {
    return { ok: false, error: "לא ניתן לאשר החזרה במצב הנוכחי" };
  }
  if (invalidPhotoPath(actorId, photoPath)) {
    return { ok: false, error: "נתיב תמונה לא תקין" };
  }

  const db = getDb();
  const existing = await db
    .select({ id: bookingEvents.id })
    .from(bookingEvents)
    .where(
      and(
        eq(bookingEvents.bookingId, bookingId),
        eq(bookingEvents.type, "return_confirmed"),
        eq(bookingEvents.actorId, actorId),
      ),
    )
    .limit(1);
  if (existing.length > 0) {
    return { ok: false, error: "כבר אישרת את ההחזרה" };
  }

  await db.insert(bookingEvents).values({
    bookingId,
    type: "return_confirmed",
    actorId,
    photoUrl: photoPath ?? null,
  });
  await notifyBookingEvent("return_confirmed", bookingId);

  const bothConfirmed = await countBothSidesConfirmed(
    db,
    bookingId,
    "return_confirmed",
    booking.renterId,
    booking.listingOwnerId,
  );
  if (bothConfirmed) {
    await db
      .update(bookings)
      .set({ status: "returned", returnedAt: new Date() })
      .where(and(eq(bookings.id, bookingId), eq(bookings.status, "picked_up")));
  }

  return { ok: true };
}

// Damage claim: lessor-only, from `returned` and still within the claim
// window (the same window resolveExpiredClaimWindows uses) — photo +
// notes are both required. Routes the booking into the admin dispute queue.
export async function fileDamageClaim(
  bookingId: string,
  actorId: string,
  photoPath: string,
  notes: string,
): Promise<LifecycleResult> {
  if (!photoPath || !notes.trim()) {
    return { ok: false, error: "יש לצרף תמונה ותיאור" };
  }
  const booking = await loadBookingDetail(bookingId);
  if (!booking || booking.listingOwnerId !== actorId) {
    return { ok: false, error: "הזמנה לא נמצאה" };
  }
  if (booking.status !== "returned") {
    return { ok: false, error: "לא ניתן לדווח על נזק במצב הנוכחי" };
  }
  if (invalidPhotoPath(actorId, photoPath)) {
    return { ok: false, error: "נתיב תמונה לא תקין" };
  }

  const db = getDb();
  const [settingsRow] = await db
    .select({ claimWindowHours: settings.claimWindowHours })
    .from(settings)
    .where(eq(settings.id, 1))
    .limit(1);
  const claimWindowHours = settingsRow?.claimWindowHours ?? 48;
  if (booking.returnedAt) {
    const deadline = new Date(booking.returnedAt).getTime() + claimWindowHours * 3_600_000;
    if (Date.now() > deadline) {
      return { ok: false, error: "חלון הגשת התביעה הסתיים" };
    }
  }

  const write = await db
    .update(bookings)
    .set({ status: "disputed" })
    .where(and(eq(bookings.id, bookingId), eq(bookings.status, "returned")))
    .returning({ id: bookings.id });
  if (write.length === 0) {
    return { ok: false, error: "לא ניתן לדווח על נזק במצב הנוכחי" };
  }

  await db.insert(bookingEvents).values({
    bookingId,
    type: "damage_claim_filed",
    actorId,
    photoUrl: photoPath,
    notes,
  });
  await notifyBookingEvent("damage_claim_filed", bookingId);
  return { ok: true };
}

// Late-return flag: lessor-only, for an item that was picked up and never
// got a return confirmation, once the expected end date has passed. Routes
// into the same admin dispute queue as a damage claim.
export async function flagLateReturn(
  bookingId: string,
  actorId: string,
  notes?: string,
): Promise<LifecycleResult> {
  const booking = await loadBookingDetail(bookingId);
  if (!booking || booking.listingOwnerId !== actorId) {
    return { ok: false, error: "הזמנה לא נמצאה" };
  }
  if (booking.status !== "picked_up") {
    return { ok: false, error: "לא ניתן לדווח על איחור במצב הנוכחי" };
  }
  if (Date.now() <= new Date(booking.endDate).getTime()) {
    return { ok: false, error: "תאריך ההחזרה הצפוי עדיין לא עבר" };
  }

  const db = getDb();
  const write = await db
    .update(bookings)
    .set({ status: "disputed" })
    .where(and(eq(bookings.id, bookingId), eq(bookings.status, "picked_up")))
    .returning({ id: bookings.id });
  if (write.length === 0) {
    return { ok: false, error: "לא ניתן לדווח על איחור במצב הנוכחי" };
  }

  await db.insert(bookingEvents).values({
    bookingId,
    type: "late_return_flagged",
    actorId,
    notes: notes?.trim() || "החזרה לא בוצעה בזמן",
  });
  await notifyBookingEvent("late_return_flagged", bookingId);
  return { ok: true };
}

// Admin dispute resolution: decides how much of the deposit hold the lessor
// keeps as damage compensation (`captureAmountCents`, 0..depositAmount).
// Releases the remainder to the renter, pays the lessor their normal payout
// plus the captured amount in one payout call, logs the decision, and
// completes the booking.
export async function resolveDispute(
  bookingId: string,
  adminId: string,
  captureAmountCents: number,
): Promise<LifecycleResult> {
  if (!Number.isInteger(captureAmountCents) || captureAmountCents < 0) {
    return { ok: false, error: "סכום תביעה לא תקין" };
  }
  const booking = await loadBookingDetail(bookingId);
  if (!booking) return { ok: false, error: "הזמנה לא נמצאה" };
  if (booking.status !== "disputed") {
    return { ok: false, error: "הזמנה זו אינה במחלוקת" };
  }

  const depositAmountCents = Math.round(Number(booking.depositAmount) * 100);
  if (captureAmountCents > depositAmountCents) {
    return { ok: false, error: "סכום התביעה גבוה מסכום הפיקדון" };
  }
  if (!booking.depositHoldId && captureAmountCents > 0) {
    return { ok: false, error: "לא קיים פיקדון לתפיסה" };
  }

  const provider = await getPaymentProvider();
  const releaseAmountCents = depositAmountCents - captureAmountCents;

  if (booking.depositHoldId) {
    const releaseResult = await provider.release({
      holdId: booking.depositHoldId,
      amountCents: releaseAmountCents,
    });
    if (!releaseResult.success) {
      return { ok: false, error: `שחרור הפיקדון נכשל: ${releaseResult.failureReason ?? "unknown"}` };
    }
  }

  const rentalFeeCents = Math.round(Number(booking.rentalFee) * 100);
  const commissionRate = Number(booking.commissionRateSnapshot ?? 0);
  const payoutCents = Math.round(rentalFeeCents * (1 - commissionRate / 100)) + captureAmountCents;

  const payoutResult = await provider.payout({ bookingId, amountCents: payoutCents });
  if (!payoutResult.success) {
    // Deposit release (if any) already succeeded and isn't undone — same
    // leave-it-and-let-the-caller-retry pattern as the rest of this file;
    // re-running resolveDispute re-releases the same amount (a no-op for
    // the mock/real PSP) and retries the payout.
    return { ok: false, error: `תשלום לבעל הנכס נכשל: ${payoutResult.failureReason ?? "unknown"}` };
  }

  const db = getDb();
  await db.insert(bookingEvents).values({
    bookingId,
    type: "admin_resolved",
    actorId: adminId,
    notes: `נתפס מהפיקדון: ₪${(captureAmountCents / 100).toFixed(2)} · שוחרר לשוכר: ₪${(releaseAmountCents / 100).toFixed(2)}`,
  });

  await db
    .update(bookings)
    .set({ status: "completed", payoutId: payoutResult.payoutId })
    .where(and(eq(bookings.id, bookingId), eq(bookings.status, "disputed")));

  await notifyBookingEvent("admin_resolved", bookingId);
  await notifyBookingEvent("booking_completed", bookingId);
  return { ok: true };
}

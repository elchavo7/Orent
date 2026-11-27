import { and, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { notifyBookingEvent } from "@/lib/notifications";
import { getPaymentProvider } from "@/lib/payments";
import { bookings, settings } from "@/lib/schema";

// No cron/background-job infrastructure exists (see CLAUDE.md) — the claim
// window doesn't auto-resolve at the exact deadline. Instead this runs
// lazily wherever a user is likely to load a page soon after
// (src/app/bookings/page.tsx calls it before rendering), self-healing a
// `returned` booking into `completed` the next time anyone looks. A booking
// could sit resolved-but-unrendered for a while if nobody visits the page;
// acceptable v1 simplification, not a bug.
export async function resolveExpiredClaimWindows(): Promise<void> {
  const db = getDb();

  const [settingsRow] = await db
    .select({ claimWindowHours: settings.claimWindowHours })
    .from(settings)
    .where(eq(settings.id, 1))
    .limit(1);
  const claimWindowHours = settingsRow?.claimWindowHours ?? 48;

  // Still `returned` is the simplest correct check for "no claim filed": a
  // damage claim or late-return flag already moves the booking to
  // `disputed` the moment it's filed, so anything still `returned` past the
  // deadline had no claim filed against it.
  const candidates = await db
    .select({
      id: bookings.id,
      returnedAt: bookings.returnedAt,
      depositHoldId: bookings.depositHoldId,
      rentalFee: bookings.rentalFee,
      commissionRateSnapshot: bookings.commissionRateSnapshot,
    })
    .from(bookings)
    .where(eq(bookings.status, "returned"));

  const provider = await getPaymentProvider();

  for (const booking of candidates) {
    if (!booking.returnedAt) continue;
    const deadline = new Date(booking.returnedAt).getTime() + claimWindowHours * 3_600_000;
    if (Date.now() < deadline) continue;

    if (booking.depositHoldId) {
      const releaseResult = await provider.release({ holdId: booking.depositHoldId });
      if (!releaseResult.success) continue; // retried on the next lazy check
    }

    const rentalFeeCents = Math.round(Number(booking.rentalFee) * 100);
    const commissionRate = Number(booking.commissionRateSnapshot ?? 0);
    const payoutCents = Math.round(rentalFeeCents * (1 - commissionRate / 100));

    const payoutResult = await provider.payout({ bookingId: booking.id, amountCents: payoutCents });
    if (!payoutResult.success) continue; // deposit already released; payout retried next time

    await db
      .update(bookings)
      .set({ status: "completed", payoutId: payoutResult.payoutId })
      .where(and(eq(bookings.id, booking.id), eq(bookings.status, "returned")));

    await notifyBookingEvent("booking_completed", booking.id);
  }
}

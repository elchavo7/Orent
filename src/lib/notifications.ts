// Single hook point every booking status change calls. Looks up who should
// hear about the event, resolves their emails via the Supabase Admin API
// (public.users has no email column — see CLAUDE.md), and sends a plain-text
// email per recipient. Best-effort: never throws, so a notification failure
// never breaks the booking-status transition that triggered it.
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { bookingEvents, bookings, listings } from "@/lib/schema";
import { getEmailProvider } from "@/lib/email";
import { createAdminClient } from "@/lib/supabase/admin";

type BookingEventType =
  | "booking_requested"
  | "booking_approved"
  | "booking_rejected"
  | "booking_cancelled"
  | "pickup_confirmed"
  | "return_confirmed"
  | "damage_claim_filed"
  | "late_return_flagged"
  | "admin_resolved"
  | "booking_completed";

type BookingForNotify = {
  renterId: string;
  listingOwnerId: string;
  listingTitle: string;
  startDate: string;
  endDate: string;
};

async function loadBookingForNotify(
  db: ReturnType<typeof getDb>,
  bookingId: string,
): Promise<BookingForNotify | null> {
  const [row] = await db
    .select({
      renterId: bookings.renterId,
      listingOwnerId: listings.ownerId,
      listingTitle: listings.title,
      startDate: bookings.startDate,
      endDate: bookings.endDate,
    })
    .from(bookings)
    .innerJoin(listings, eq(bookings.listingId, listings.id))
    .where(eq(bookings.id, bookingId))
    .limit(1);
  return row ?? null;
}

// pickup_confirmed/return_confirmed fire once per side, not once per
// booking — "who should hear this" depends on who just confirmed. The
// caller (booking-lifecycle.ts) doesn't pass the actor through
// notifyBookingEvent, so we read it back from the event we just inserted:
// the other side didn't act, so they're the one who needs to know.
async function findConfirmingActor(
  db: ReturnType<typeof getDb>,
  bookingId: string,
  type: "pickup_confirmed" | "return_confirmed",
): Promise<string | null> {
  const [latest] = await db
    .select({ actorId: bookingEvents.actorId })
    .from(bookingEvents)
    .where(and(eq(bookingEvents.bookingId, bookingId), eq(bookingEvents.type, type)))
    .orderBy(desc(bookingEvents.createdAt))
    .limit(1);
  return latest?.actorId ?? null;
}

// Which user ids should be notified for this event type.
async function resolveRecipientUserIds(
  db: ReturnType<typeof getDb>,
  type: BookingEventType,
  bookingId: string,
  booking: BookingForNotify,
): Promise<string[]> {
  const { renterId, listingOwnerId } = booking;
  switch (type) {
    case "booking_requested":
      return [listingOwnerId];
    case "booking_approved":
    case "booking_rejected":
      return [renterId];
    case "booking_cancelled":
    case "admin_resolved":
    case "booking_completed":
      return [renterId, listingOwnerId];
    case "damage_claim_filed":
    case "late_return_flagged":
      // The lessor filed/flagged this themselves — only the renter needs
      // telling (admin is notified separately, see ADMIN_EMAILS below).
      return [renterId];
    case "pickup_confirmed":
    case "return_confirmed": {
      const confirmer = await findConfirmingActor(db, bookingId, type);
      if (confirmer === renterId) return [listingOwnerId];
      if (confirmer === listingOwnerId) return [renterId];
      return [renterId, listingOwnerId]; // unknown actor — notify both, safe default
    }
  }
}

function adminEmailsFor(type: BookingEventType): string[] {
  if (type !== "damage_claim_filed" && type !== "late_return_flagged") return [];
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);
}

async function resolveUserEmail(userId: string): Promise<string | null> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.auth.admin.getUserById(userId);
    if (error || !data?.user?.email) {
      console.error(`[notify] could not resolve email for user=${userId}:`, error);
      return null;
    }
    return data.user.email;
  } catch (err) {
    console.error(`[notify] error resolving email for user=${userId}:`, err);
    return null;
  }
}

function buildTemplate(
  type: BookingEventType,
  booking: BookingForNotify,
): { subject: string; body: string } {
  const title = booking.listingTitle;
  const period = `${booking.startDate} עד ${booking.endDate}`;
  switch (type) {
    case "booking_requested":
      return {
        subject: `בקשת הזמנה חדשה: ${title}`,
        body: `התקבלה בקשת הזמנה עבור "${title}" לתקופה ${period}. היכנסו לאתר לאישור או דחייה.`,
      };
    case "booking_approved":
      return {
        subject: `ההזמנה שלך אושרה: ${title}`,
        body: `הבקשה שלך לפריט "${title}" לתקופה ${period} אושרה.`,
      };
    case "booking_rejected":
      return {
        subject: `ההזמנה שלך נדחתה: ${title}`,
        body: `הבקשה שלך לפריט "${title}" לתקופה ${period} נדחתה.`,
      };
    case "booking_cancelled":
      return {
        subject: `ההזמנה בוטלה: ${title}`,
        body: `ההזמנה לפריט "${title}" לתקופה ${period} בוטלה.`,
      };
    case "pickup_confirmed":
      return {
        subject: `אישור איסוף: ${title}`,
        body: `הצד השני אישר את איסוף הפריט "${title}". אם גם אתם אספתם את הפריט, אשרו זאת באתר כדי להתקדם.`,
      };
    case "return_confirmed":
      return {
        subject: `אישור החזרה: ${title}`,
        body: `הצד השני אישר את החזרת הפריט "${title}". אם גם אתם מאשרים את ההחזרה, היכנסו לאתר.`,
      };
    case "damage_claim_filed":
      return {
        subject: `הוגשה תביעת נזק: ${title}`,
        body: `בעל הפריט "${title}" הגיש תביעת נזק להזמנה שהתקיימה ${period}. הנושא יטופל בקרוב.`,
      };
    case "late_return_flagged":
      return {
        subject: `דיווח על החזרה מאוחרת: ${title}`,
        body: `בעל הפריט "${title}" דיווח שהפריט לא הוחזר בזמן (תקופת ההזמנה: ${period}). הנושא יטופל בקרוב.`,
      };
    case "admin_resolved":
      return {
        subject: `הכרעה בתביעה: ${title}`,
        body: `המחלוקת בנוגע להזמנת "${title}" (${period}) הוכרעה על ידי הצוות.`,
      };
    case "booking_completed":
      return {
        subject: `ההזמנה הושלמה: ${title}`,
        body: `ההזמנה לפריט "${title}" (${period}) הושלמה.`,
      };
  }
}

export async function notifyBookingEvent(
  type: BookingEventType,
  bookingId: string,
): Promise<void> {
  try {
    const db = getDb();
    const booking = await loadBookingForNotify(db, bookingId);
    if (!booking) {
      console.error(`[notify] booking not found: ${bookingId}`);
      return;
    }

    const userIds = await resolveRecipientUserIds(db, type, bookingId, booking);
    const userEmails = await Promise.all(userIds.map(resolveUserEmail));
    const recipients = Array.from(
      new Set([...userEmails.filter((e): e is string => !!e), ...adminEmailsFor(type)]),
    );
    if (recipients.length === 0) {
      console.error(`[notify] no resolvable recipients for ${type} booking=${bookingId}`);
      return;
    }

    const { subject, body } = buildTemplate(type, booking);
    const provider = getEmailProvider();
    await Promise.all(recipients.map((to) => provider.send({ to, subject, body })));
  } catch (err) {
    // Notifications are best-effort — never let a send failure break the
    // booking-status transition that triggered it.
    console.error(`[notify] failed to send notifications for ${type} booking=${bookingId}:`, err);
  }
}

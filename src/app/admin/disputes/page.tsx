import { and, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { bookingEvents, bookings, listings } from "@/lib/schema";
import { createClient } from "@/lib/supabase/server";
import { ResolveForm } from "./resolve-form";

const TRIGGER_TYPES = ["damage_claim_filed", "late_return_flagged"] as const;

const TRIGGER_LABELS: Record<string, string> = {
  damage_claim_filed: "תביעת נזק",
  late_return_flagged: "דיווח איחור בהחזרה",
};

// Admin gate lives in src/app/admin/layout.tsx.
export default async function AdminDisputesPage() {
  const supabase = await createClient();
  const db = getDb();
  const disputed = await db
    .select({
      id: bookings.id,
      listingTitle: listings.title,
      rentalFee: bookings.rentalFee,
      depositAmount: bookings.depositAmount,
      commissionRateSnapshot: bookings.commissionRateSnapshot,
    })
    .from(bookings)
    .innerJoin(listings, eq(bookings.listingId, listings.id))
    .where(eq(bookings.status, "disputed"));

  const disputedIds = disputed.map((b) => b.id);
  const triggerEvents = disputedIds.length
    ? await db
        .select({
          bookingId: bookingEvents.bookingId,
          type: bookingEvents.type,
          photoUrl: bookingEvents.photoUrl,
          notes: bookingEvents.notes,
        })
        .from(bookingEvents)
        .where(
          and(
            inArray(bookingEvents.bookingId, disputedIds),
            inArray(bookingEvents.type, TRIGGER_TYPES),
          ),
        )
        .orderBy(desc(bookingEvents.createdAt))
    : [];

  // Most recent trigger event per booking (orderBy desc above — first match wins).
  const triggerByBooking = new Map<string, (typeof triggerEvents)[number]>();
  for (const ev of triggerEvents) {
    if (!triggerByBooking.has(ev.bookingId)) triggerByBooking.set(ev.bookingId, ev);
  }

  const rows = await Promise.all(
    disputed.map(async (b) => {
      const trigger = triggerByBooking.get(b.id) ?? null;
      let signedUrl: string | null = null;
      if (trigger?.photoUrl) {
        const { data } = await supabase.storage
          .from("booking-photos")
          .createSignedUrl(trigger.photoUrl, 300);
        signedUrl = data?.signedUrl ?? null;
      }
      return { ...b, trigger, signedUrl };
    }),
  );

  return (
    <main className="flex flex-1 flex-col items-center gap-6 p-16">
      <h1 className="text-2xl font-semibold">תביעות ודיווחי איחור</h1>
      {rows.length === 0 && <p>אין תביעות פתוחות.</p>}
      <ul className="flex w-full max-w-md flex-col gap-4">
        {rows.map((b) => (
          <li
            key={b.id}
            className="flex flex-col gap-2 rounded border border-zinc-300 p-4 dark:border-zinc-700"
          >
            <span className="font-medium">{b.listingTitle}</span>
            <span className="text-sm text-zinc-600 dark:text-zinc-400">
              {b.trigger ? TRIGGER_LABELS[b.trigger.type] ?? b.trigger.type : "—"}
            </span>
            {b.trigger?.notes && <p className="text-sm">{b.trigger.notes}</p>}
            {b.signedUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- signed URL, not an optimizable static asset
              <img
                src={b.signedUrl}
                alt="תיעוד התביעה"
                className="max-w-xs rounded border"
              />
            )}
            <p className="text-sm">
              פיקדון: ₪{b.depositAmount} · דמי השכרה: ₪{b.rentalFee} · עמלה:{" "}
              {b.commissionRateSnapshot}%
            </p>
            <ResolveForm bookingId={b.id} depositAmount={b.depositAmount} />
          </li>
        ))}
      </ul>
    </main>
  );
}

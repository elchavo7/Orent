import { and, desc, eq, inArray } from "drizzle-orm";
import { Badge } from "@/components/ui/badge";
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
    <main className="flex flex-1 flex-col gap-6 p-6 md:p-10">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        <h1 className="text-2xl font-semibold">תביעות ודיווחי איחור</h1>

        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium text-muted-foreground">
            תביעות פתוחות {rows.length > 0 && `(${rows.length})`}
          </h2>
          {rows.length === 0 ? (
            <p className="rounded-md border border-border bg-surface p-4 text-sm text-muted-foreground">
              אין תביעות פתוחות.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {rows.map((b) => (
                <li
                  key={b.id}
                  className="flex flex-col gap-3 rounded-md border border-border bg-surface p-4"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground">{b.listingTitle}</span>
                    {b.trigger ? (
                      <Badge tone="danger">
                        {TRIGGER_LABELS[b.trigger.type] ?? b.trigger.type}
                      </Badge>
                    ) : (
                      <span className="text-sm text-muted-foreground">—</span>
                    )}
                  </div>
                  {b.trigger?.notes && (
                    <p className="text-sm text-foreground">{b.trigger.notes}</p>
                  )}
                  {b.signedUrl && (
                    // eslint-disable-next-line @next/next/no-img-element -- signed URL, not an optimizable static asset
                    <img
                      src={b.signedUrl}
                      alt="תיעוד התביעה"
                      width={320}
                      height={200}
                      className="h-48 w-full max-w-xs rounded-md border border-border bg-surface-muted object-cover"
                    />
                  )}
                  <ResolveForm
                    bookingId={b.id}
                    rentalFee={b.rentalFee}
                    depositAmount={b.depositAmount}
                    commissionRateSnapshot={b.commissionRateSnapshot}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}

import { and, desc, eq, inArray } from "drizzle-orm";
import { Scale } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { getDb } from "@/lib/db";
import { bookingEvents, bookings, listings } from "@/lib/schema";
import { createClient } from "@/lib/supabase/server";
import { ResolveForm } from "./resolve-form";

const TRIGGER_TYPES = ["damage_claim_filed", "late_return_flagged"] as const;

// Admin gate lives in src/app/admin/layout.tsx.
export default async function AdminDisputesPage() {
  const t = await getTranslations("admin.disputes");
  const triggerLabels = t.raw("triggers") as Record<string, string>;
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
    <Container className="flex flex-col gap-8 py-8 sm:py-10">
      <PageHeader title={t("title")} description={t("description")} />

      <section className="flex max-w-3xl flex-col gap-4">
        <h2 className="text-xl font-semibold text-foreground">
          {t("queueTitle")}{" "}
          <span className="font-normal text-muted-foreground tabular-nums">({rows.length})</span>
        </h2>
        {rows.length === 0 ? (
          <EmptyState icon={Scale} title={t("emptyTitle")} description={t("emptyBody")} />
        ) : (
          <ul className="flex flex-col gap-4">
            {rows.map((b) => (
              <li
                key={b.id}
                className="flex flex-col gap-5 rounded-2xl border border-border bg-surface p-4 sm:p-6"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  {b.signedUrl && (
                    <a
                      href={b.signedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t("openPhoto")}
                      className="block w-fit shrink-0 overflow-hidden rounded-xl border border-border transition-shadow hover:shadow-card"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- signed URL, not an optimizable static asset */}
                      <img
                        src={b.signedUrl}
                        alt={t("photoAlt")}
                        width={240}
                        height={160}
                        className="h-40 w-60 bg-surface-muted object-cover"
                      />
                    </a>
                  )}
                  <div className="flex min-w-0 flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {/* listing title is user content — rendered as authored */}
                      <span className="font-semibold text-foreground">{b.listingTitle}</span>
                      {b.trigger ? (
                        <Badge tone="danger">{triggerLabels[b.trigger.type] ?? b.trigger.type}</Badge>
                      ) : (
                        <span className="text-sm text-muted-foreground">—</span>
                      )}
                    </div>
                    {b.trigger?.notes && (
                      <div className="flex flex-col gap-1">
                        <span className="text-sm text-muted-foreground">{t("notesLabel")}</span>
                        <p className="whitespace-pre-line text-[0.9375rem] text-foreground">
                          {b.trigger.notes}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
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
    </Container>
  );
}

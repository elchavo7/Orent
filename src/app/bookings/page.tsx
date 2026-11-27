import { and, count, desc, eq, inArray } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { resolveExpiredClaimWindows } from "@/lib/claim-window";
import { getDb } from "@/lib/db";
import { bookingEvents, bookings, listings, reviews, users } from "@/lib/schema";
import { createClient } from "@/lib/supabase/server";
import { BookingActions } from "./booking-actions";
import { CancelButton } from "./cancel-button";
import { ConfirmEventForm } from "./confirm-event-form";
import { DamageClaimForm } from "./damage-claim-form";
import { LateReturnButton } from "./late-return-button";
import { ReviewForm } from "./review-form";

const RENTER_CANCELLABLE_STATUSES = new Set(["requested", "confirmed"]);

// Once a booking passes confirmation, both sides need to actually coordinate
// the handoff — reveal the other party's phone + the listing's exact meeting
// point only from this point on, never before (location_exact must stay
// hidden pre-confirmation, per Phase 3/12's privacy requirement).
const COORDINATION_REVEALED_STATUSES = new Set([
  "confirmed",
  "picked_up",
  "returned",
  "completed",
  "disputed",
]);

// Renter's own requests and requests against the current user's listings,
// in one page — "your call on UI" per the Phase 4 spec.
export default async function BookingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  // Lazy self-healing check: no cron infra exists, so this is where
  // `returned` bookings past their claim window actually complete (see
  // src/lib/claim-window.ts). Awaited so the lists below reflect it.
  await resolveExpiredClaimWindows();

  const t = await getTranslations("bookings");
  const statusLabels = t.raw("status") as Record<string, string>;
  const statusLabel = (status: string) => statusLabels[status] ?? status;

  const db = getDb();
  const columns = {
    id: bookings.id,
    status: bookings.status,
    startDate: bookings.startDate,
    endDate: bookings.endDate,
    rentalFee: bookings.rentalFee,
    depositAmount: bookings.depositAmount,
    listingId: listings.id,
    listingTitle: listings.title,
  };

  const asRenter = await db
    .select({ ...columns, locationExact: listings.locationExact, counterpartPhone: users.phone })
    .from(bookings)
    .innerJoin(listings, eq(bookings.listingId, listings.id))
    .innerJoin(users, eq(listings.ownerId, users.id))
    .where(eq(bookings.renterId, user.id))
    .orderBy(desc(bookings.createdAt));

  const asLessor = await db
    .select({ ...columns, locationExact: listings.locationExact, counterpartPhone: users.phone })
    .from(bookings)
    .innerJoin(listings, eq(bookings.listingId, listings.id))
    .innerJoin(users, eq(bookings.renterId, users.id))
    .where(eq(listings.ownerId, user.id))
    .orderBy(desc(bookings.createdAt));

  // Simple, truthful "record" surface for lessor-initiated cancellations
  // (Phase 5 requires logging these against the lessor, visibly) — a count
  // on their own bookings page, not a public reputation page.
  const [lessorCancelledCount] = await db
    .select({ total: count() })
    .from(bookingEvents)
    .where(and(eq(bookingEvents.type, "lessor_cancelled"), eq(bookingEvents.actorId, user.id)));

  // Who (renter/lessor) has already confirmed pickup/return for which
  // booking — drives which confirm button (if any) this viewer sees.
  const allBookingIds = [...asRenter, ...asLessor].map((b) => b.id);
  const confirmEvents = allBookingIds.length
    ? await db
        .select({
          bookingId: bookingEvents.bookingId,
          type: bookingEvents.type,
          actorId: bookingEvents.actorId,
        })
        .from(bookingEvents)
        .where(
          and(
            inArray(bookingEvents.bookingId, allBookingIds),
            inArray(bookingEvents.type, ["pickup_confirmed", "return_confirmed"]),
          ),
        )
    : [];
  const confirmedPickupBy = new Map<string, Set<string>>();
  const confirmedReturnBy = new Map<string, Set<string>>();
  for (const ev of confirmEvents) {
    if (!ev.actorId) continue;
    const map = ev.type === "pickup_confirmed" ? confirmedPickupBy : confirmedReturnBy;
    if (!map.has(ev.bookingId)) map.set(ev.bookingId, new Set());
    map.get(ev.bookingId)!.add(ev.actorId);
  }
  const confirmedByMe = (map: Map<string, Set<string>>, bookingId: string) =>
    map.get(bookingId)?.has(user.id) ?? false;

  // Which `completed` bookings this user has already reviewed (so the
  // "leave a review" prompt doesn't show twice).
  const myReviews = allBookingIds.length
    ? await db
        .select({ bookingId: reviews.bookingId })
        .from(reviews)
        .where(and(inArray(reviews.bookingId, allBookingIds), eq(reviews.authorId, user.id)))
    : [];
  const reviewedByMe = new Set(myReviews.map((r) => r.bookingId));

  return (
    <main className="flex flex-1 flex-col items-center gap-10 p-16">
      <section className="flex w-full max-w-md flex-col gap-4">
        <h1 className="text-2xl font-semibold">{t("renterSection.title")}</h1>
        {asRenter.length === 0 && <p>{t("renterSection.empty")}</p>}
        <ul className="flex flex-col gap-3">
          {asRenter.map((b) => (
            <li key={b.id} className="rounded border border-zinc-300 p-4 dark:border-zinc-700">
              <Link href={`/listings/${b.listingId}`} className="font-medium underline">
                {b.listingTitle}
              </Link>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                {b.startDate} – {b.endDate} · {statusLabel(b.status)}
              </p>
              <p className="text-sm">
                {t("feeDepositLine", { fee: b.rentalFee, deposit: b.depositAmount })}
              </p>
              {COORDINATION_REVEALED_STATUSES.has(b.status) && (
                <div className="mt-1 rounded bg-zinc-100 p-2 text-sm dark:bg-zinc-800">
                  <p className="font-medium">{t("coordination.title")}</p>
                  <p>
                    {t("coordination.phone", {
                      party: t("coordination.owner"),
                      phone: b.counterpartPhone ?? t("coordination.notProvided"),
                    })}
                  </p>
                  <p>
                    {t("coordination.location", {
                      location: b.locationExact ?? t("coordination.notProvided"),
                    })}
                  </p>
                </div>
              )}
              {RENTER_CANCELLABLE_STATUSES.has(b.status) && (
                <CancelButton bookingId={b.id} role="renter" />
              )}
              {b.status === "confirmed" &&
                (confirmedByMe(confirmedPickupBy, b.id) ? (
                  <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                    {t("waitingPickupOther")}
                  </p>
                ) : (
                  <ConfirmEventForm bookingId={b.id} kind="pickup" />
                ))}
              {b.status === "picked_up" &&
                (confirmedByMe(confirmedReturnBy, b.id) ? (
                  <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                    {t("waitingReturnOther")}
                  </p>
                ) : (
                  <ConfirmEventForm bookingId={b.id} kind="return" />
                ))}
              {b.status === "completed" &&
                (reviewedByMe.has(b.id) ? (
                  <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                    {t("alreadyReviewed")}
                  </p>
                ) : (
                  <ReviewForm bookingId={b.id} />
                ))}
            </li>
          ))}
        </ul>
      </section>

      <section className="flex w-full max-w-md flex-col gap-4">
        <h2 className="text-2xl font-semibold">{t("lessorSection.title")}</h2>
        {lessorCancelledCount.total > 0 && (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {t("lessorCancelledCount", { count: lessorCancelledCount.total })}
          </p>
        )}
        {asLessor.length === 0 && <p>{t("lessorSection.empty")}</p>}
        <ul className="flex flex-col gap-3">
          {asLessor.map((b) => (
            <li key={b.id} className="rounded border border-zinc-300 p-4 dark:border-zinc-700">
              <Link href={`/listings/${b.listingId}`} className="font-medium underline">
                {b.listingTitle}
              </Link>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                {b.startDate} – {b.endDate} · {statusLabel(b.status)}
              </p>
              <p className="text-sm">
                {t("feeDepositLine", { fee: b.rentalFee, deposit: b.depositAmount })}
              </p>
              {COORDINATION_REVEALED_STATUSES.has(b.status) && (
                <div className="mt-1 rounded bg-zinc-100 p-2 text-sm dark:bg-zinc-800">
                  <p className="font-medium">{t("coordination.title")}</p>
                  <p>
                    {t("coordination.phone", {
                      party: t("coordination.renter"),
                      phone: b.counterpartPhone ?? t("coordination.notProvided"),
                    })}
                  </p>
                  <p>
                    {t("coordination.location", {
                      location: b.locationExact ?? t("coordination.notProvided"),
                    })}
                  </p>
                </div>
              )}
              {b.status === "requested" && <BookingActions bookingId={b.id} />}
              {b.status === "confirmed" && <CancelButton bookingId={b.id} role="lessor" />}
              {b.status === "confirmed" &&
                (confirmedByMe(confirmedPickupBy, b.id) ? (
                  <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                    {t("waitingPickupOther")}
                  </p>
                ) : (
                  <ConfirmEventForm bookingId={b.id} kind="pickup" />
                ))}
              {b.status === "picked_up" && (
                <>
                  {confirmedByMe(confirmedReturnBy, b.id) ? (
                    <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                      {t("waitingReturnOther")}
                    </p>
                  ) : (
                    <ConfirmEventForm bookingId={b.id} kind="return" />
                  )}
                  <LateReturnButton bookingId={b.id} />
                </>
              )}
              {b.status === "returned" && <DamageClaimForm bookingId={b.id} />}
              {b.status === "completed" &&
                (reviewedByMe.has(b.id) ? (
                  <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                    {t("alreadyReviewed")}
                  </p>
                ) : (
                  <ReviewForm bookingId={b.id} />
                ))}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

import { and, count, desc, eq, inArray } from "drizzle-orm";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Inbox,
  MapPin,
  PackageSearch,
  Phone,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { Badge, bookingStatusTone } from "@/components/ui/badge";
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

type Coordination = { title: string; phoneLine: string; locationLine: string };

// A single muted, icon-led status line ("waiting on the other side",
// "already reviewed") — kept visually lighter than the action controls
// above it so it doesn't compete with an actual button for attention.
function StatusNote({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
      <Icon size={14} strokeWidth={1.5} className="shrink-0" />
      {children}
    </p>
  );
}

// Friendly empty state, not a bare sentence — teaches what belongs in this
// list and, for the renter side, offers the one next step that fills it.
function EmptyState({
  icon: Icon,
  message,
  ctaHref,
  ctaLabel,
}: {
  icon: LucideIcon;
  message: string;
  ctaHref?: string;
  ctaLabel?: string;
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border bg-surface px-6 py-10 text-center">
      <Icon size={28} strokeWidth={1.5} className="text-muted-foreground" />
      <p className="text-sm text-muted-foreground">{message}</p>
      {ctaHref && ctaLabel && (
        <Link href={ctaHref} className="text-sm font-medium text-accent hover:underline">
          {ctaLabel}
        </Link>
      )}
    </div>
  );
}

// One booking row's structure, shared by the renter and lessor sections:
// header (listing + status), info (dates + fee/deposit), then a clearly
// separated actions area, then the coordination box, in that order —
// actions are "what can I do right now", coordination is reference detail
// to consult once you know what you're doing.
function BookingCard({
  listingId,
  listingTitle,
  status,
  statusLabel,
  startDate,
  endDate,
  feeDepositLine,
  actions,
  coordination,
}: {
  listingId: string;
  listingTitle: string;
  status: string;
  statusLabel: string;
  startDate: string;
  endDate: string;
  feeDepositLine: string;
  actions: ReactNode;
  coordination: Coordination | null;
}) {
  return (
    <li className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4">
      <div className="flex items-start justify-between gap-3">
        <Link href={`/listings/${listingId}`} className="font-medium text-foreground hover:underline">
          {listingTitle}
        </Link>
        <Badge tone={bookingStatusTone(status)}>{statusLabel}</Badge>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <Calendar size={14} strokeWidth={1.5} className="shrink-0" />
          {startDate} – {endDate}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Wallet size={14} strokeWidth={1.5} className="shrink-0" />
          {feeDepositLine}
        </span>
      </div>

      {actions && <div className="flex flex-col gap-3 border-t border-border pt-3">{actions}</div>}

      {coordination && (
        <div className="flex flex-col gap-1.5 rounded-md bg-surface-muted p-3 text-sm">
          <p className="font-medium text-foreground">{coordination.title}</p>
          <p className="flex items-center gap-1.5 text-muted-foreground">
            <Phone size={14} strokeWidth={1.5} className="shrink-0" />
            <span>{coordination.phoneLine}</span>
          </p>
          <p className="flex items-center gap-1.5 text-muted-foreground">
            <MapPin size={14} strokeWidth={1.5} className="shrink-0" />
            <span>{coordination.locationLine}</span>
          </p>
        </div>
      )}
    </li>
  );
}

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

  const coordinationFor = (
    b: { status: string; locationExact: string | null; counterpartPhone: string | null },
    party: "renter" | "owner",
  ): Coordination | null =>
    COORDINATION_REVEALED_STATUSES.has(b.status)
      ? {
          title: t("coordination.title"),
          phoneLine: t("coordination.phone", {
            party: t(`coordination.${party}`),
            phone: b.counterpartPhone ?? t("coordination.notProvided"),
          }),
          locationLine: t("coordination.location", {
            location: b.locationExact ?? t("coordination.notProvided"),
          }),
        }
      : null;

  return (
    <main className="flex flex-1 flex-col items-center gap-10 p-6 sm:p-16">
      <div className="flex w-full max-w-2xl flex-col gap-10">
        <section className="flex flex-col gap-4">
          <h1 className="text-2xl font-semibold text-foreground">{t("renterSection.title")}</h1>
          {asRenter.length === 0 ? (
            <EmptyState
              icon={PackageSearch}
              message={t("renterSection.empty")}
              ctaHref="/listings"
              ctaLabel={t("renterSection.browseCta")}
            />
          ) : (
            <ul className="flex flex-col gap-3">
              {asRenter.map((b) => {
                const hasActions =
                  RENTER_CANCELLABLE_STATUSES.has(b.status) ||
                  b.status === "confirmed" ||
                  b.status === "picked_up" ||
                  b.status === "completed";
                return (
                  <BookingCard
                    key={b.id}
                    listingId={b.listingId}
                    listingTitle={b.listingTitle}
                    status={b.status}
                    statusLabel={statusLabel(b.status)}
                    startDate={b.startDate}
                    endDate={b.endDate}
                    feeDepositLine={t("feeDepositLine", { fee: b.rentalFee, deposit: b.depositAmount })}
                    coordination={coordinationFor(b, "owner")}
                    actions={
                      hasActions && (
                        <>
                          {RENTER_CANCELLABLE_STATUSES.has(b.status) && (
                            <CancelButton bookingId={b.id} role="renter" />
                          )}
                          {b.status === "confirmed" &&
                            (confirmedByMe(confirmedPickupBy, b.id) ? (
                              <StatusNote icon={Clock}>{t("waitingPickupOther")}</StatusNote>
                            ) : (
                              <ConfirmEventForm bookingId={b.id} kind="pickup" />
                            ))}
                          {b.status === "picked_up" &&
                            (confirmedByMe(confirmedReturnBy, b.id) ? (
                              <StatusNote icon={Clock}>{t("waitingReturnOther")}</StatusNote>
                            ) : (
                              <ConfirmEventForm bookingId={b.id} kind="return" />
                            ))}
                          {b.status === "completed" &&
                            (reviewedByMe.has(b.id) ? (
                              <StatusNote icon={CheckCircle2}>{t("alreadyReviewed")}</StatusNote>
                            ) : (
                              <ReviewForm bookingId={b.id} />
                            ))}
                        </>
                      )
                    }
                  />
                );
              })}
            </ul>
          )}
        </section>

        <hr className="border-border" />

        <section className="flex flex-col gap-4">
          <h2 className="text-2xl font-semibold text-foreground">{t("lessorSection.title")}</h2>
          {lessorCancelledCount.total > 0 && (
            <p className="text-sm text-muted-foreground">
              {t("lessorCancelledCount", { count: lessorCancelledCount.total })}
            </p>
          )}
          {asLessor.length === 0 ? (
            <EmptyState icon={Inbox} message={t("lessorSection.empty")} />
          ) : (
            <ul className="flex flex-col gap-3">
              {asLessor.map((b) => {
                const hasActions =
                  b.status === "requested" ||
                  b.status === "confirmed" ||
                  b.status === "picked_up" ||
                  b.status === "returned" ||
                  b.status === "completed";
                return (
                  <BookingCard
                    key={b.id}
                    listingId={b.listingId}
                    listingTitle={b.listingTitle}
                    status={b.status}
                    statusLabel={statusLabel(b.status)}
                    startDate={b.startDate}
                    endDate={b.endDate}
                    feeDepositLine={t("feeDepositLine", { fee: b.rentalFee, deposit: b.depositAmount })}
                    coordination={coordinationFor(b, "renter")}
                    actions={
                      hasActions && (
                        <>
                          {b.status === "requested" && <BookingActions bookingId={b.id} />}
                          {b.status === "confirmed" && <CancelButton bookingId={b.id} role="lessor" />}
                          {b.status === "confirmed" &&
                            (confirmedByMe(confirmedPickupBy, b.id) ? (
                              <StatusNote icon={Clock}>{t("waitingPickupOther")}</StatusNote>
                            ) : (
                              <ConfirmEventForm bookingId={b.id} kind="pickup" />
                            ))}
                          {b.status === "picked_up" && (
                            <>
                              {confirmedByMe(confirmedReturnBy, b.id) ? (
                                <StatusNote icon={Clock}>{t("waitingReturnOther")}</StatusNote>
                              ) : (
                                <ConfirmEventForm bookingId={b.id} kind="return" />
                              )}
                              <LateReturnButton bookingId={b.id} />
                            </>
                          )}
                          {b.status === "returned" && <DamageClaimForm bookingId={b.id} />}
                          {b.status === "completed" &&
                            (reviewedByMe.has(b.id) ? (
                              <StatusNote icon={CheckCircle2}>{t("alreadyReviewed")}</StatusNote>
                            ) : (
                              <ReviewForm bookingId={b.id} />
                            ))}
                        </>
                      )
                    }
                  />
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}

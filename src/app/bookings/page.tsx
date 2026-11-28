import { and, count, desc, eq, inArray } from "drizzle-orm";
import {
  CheckCircle2,
  Clock,
  ImageOff,
  Inbox,
  MapPin,
  PackageSearch,
  Phone,
  type LucideIcon,
} from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { Badge, bookingStatusTone } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Tabs } from "@/components/ui/tabs";
import { resolveExpiredClaimWindows } from "@/lib/claim-window";
import { getDb } from "@/lib/db";
import { formatDateRange, formatShekels } from "@/lib/format";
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

// Statuses where nothing will happen anymore — they sink to "Past".
const CLOSED_STATUSES = new Set(["cancelled", "rejected"]);

// Statuses with no button on the row for this side, where a one-line "what
// happens next" hint keeps the row from looking stuck. Copy only — mirrors
// the existing status machine, doesn't drive it.
const RENTER_HINT_STATUSES = new Set(["requested", "approved", "returned", "disputed"]);
const LESSOR_HINT_STATUSES = new Set(["approved", "returned", "disputed"]);

type Tab = "renting" | "lending";
type Group = "action" | "active" | "past";

type Coordination = {
  title: string;
  phoneLabel: string;
  phone: string | null;
  locationLabel: string;
  location: string;
  notProvided: string;
};

// A single muted, icon-led status line ("waiting on the other side",
// "already reviewed") — kept visually lighter than the action controls
// so it doesn't compete with an actual button for attention.
function StatusNote({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
      <Icon size={16} strokeWidth={1.5} aria-hidden className="shrink-0" />
      {children}
    </p>
  );
}

// One booking row, shared by both tabs: thumbnail · title/dates/price ·
// status, then the coordination panel (revealed statuses only), then the
// actions row. Heavy steps open in a dialog from their button, so the row
// stays compact.
function BookingRow({
  listingId,
  listingTitle,
  photo,
  status,
  statusLabel,
  dates,
  priceLine,
  hint,
  actions,
  coordination,
}: {
  listingId: string;
  listingTitle: string;
  photo: string | null;
  status: string;
  statusLabel: string;
  dates: string;
  priceLine: ReactNode;
  hint: string | null;
  actions: ReactNode;
  coordination: Coordination | null;
}) {
  return (
    <li className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <div className="flex items-start gap-4">
        <Link
          href={`/listings/${listingId}`}
          tabIndex={-1}
          aria-hidden
          className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-surface-muted sm:size-24"
        >
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- public storage URL
            <img src={photo} alt="" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <span className="absolute inset-0 flex items-center justify-center">
              <ImageOff size={20} strokeWidth={1.5} className="text-muted-foreground" />
            </span>
          )}
        </Link>

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-start justify-between gap-3">
            {/* listing title is user content — rendered as authored */}
            <Link
              href={`/listings/${listingId}`}
              className="line-clamp-2 text-base font-semibold text-foreground hover:underline"
            >
              {listingTitle}
            </Link>
            <Badge tone={bookingStatusTone(status)} className="mt-0.5">
              {statusLabel}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">{dates}</p>
          <p className="text-sm text-muted-foreground tabular-nums">{priceLine}</p>
          {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
        </div>
      </div>

      {coordination && (
        <div className="flex flex-col gap-2 rounded-xl bg-surface-muted p-4 text-sm">
          <p className="font-medium text-foreground">{coordination.title}</p>
          <p className="flex items-center gap-2 text-muted-foreground">
            <Phone size={16} strokeWidth={1.5} aria-hidden className="shrink-0" />
            <span>{coordination.phoneLabel}</span>
            {coordination.phone ? (
              <a
                href={`tel:${coordination.phone}`}
                dir="ltr"
                className="font-medium text-foreground tabular-nums underline-offset-4 hover:underline"
              >
                {coordination.phone}
              </a>
            ) : (
              <span className="text-foreground">{coordination.notProvided}</span>
            )}
          </p>
          <p className="flex items-start gap-2 text-muted-foreground">
            <MapPin size={16} strokeWidth={1.5} aria-hidden className="mt-0.5 shrink-0" />
            <span>
              {coordination.locationLabel}{" "}
              <span className="text-foreground">{coordination.location}</span>
            </span>
          </p>
        </div>
      )}

      {actions && (
        <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">{actions}</div>
      )}
    </li>
  );
}

function GroupSection({
  title,
  count: n,
  children,
}: {
  title: string;
  count: number;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold text-foreground sm:text-[1.375rem]">
        {title} <span className="font-normal text-muted-foreground tabular-nums">({n})</span>
      </h2>
      <ul className="flex flex-col gap-4">{children}</ul>
    </section>
  );
}

// Renter's own requests and requests against the current user's listings,
// split into Renting / Lending tabs (?tab=) and grouped by what needs doing.
export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in?next=%2Fbookings");

  // Lazy self-healing check: no cron infra exists, so this is where
  // `returned` bookings past their claim window actually complete (see
  // src/lib/claim-window.ts). Awaited so the lists below reflect it.
  await resolveExpiredClaimWindows();

  const t = await getTranslations("bookings");
  const locale = await getLocale();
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
    listingPhotos: listings.photos,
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

  type Row = (typeof asRenter)[number];

  // Presentation-only grouping over the data above: "needs your action" is
  // exactly the set of rows that render an action control for this side.
  const groupFor = (b: Row, side: Tab): Group => {
    if (CLOSED_STATUSES.has(b.status)) return "past";
    if (b.status === "completed") return reviewedByMe.has(b.id) ? "past" : "action";
    if (b.status === "confirmed" && !confirmedByMe(confirmedPickupBy, b.id)) return "action";
    if (b.status === "picked_up" && !confirmedByMe(confirmedReturnBy, b.id)) return "action";
    if (side === "lending" && (b.status === "requested" || b.status === "returned")) return "action";
    return "active";
  };

  const countAction = (rows: Row[], side: Tab) =>
    rows.filter((b) => groupFor(b, side) === "action").length;
  const renterActionCount = countAction(asRenter, "renting");
  const lessorActionCount = countAction(asLessor, "lending");

  // ?tab= wins; otherwise open Lending only when that's where the work is.
  const params = await searchParams;
  const requestedTab = Array.isArray(params.tab) ? params.tab[0] : params.tab;
  const tab: Tab =
    requestedTab === "renting" || requestedTab === "lending"
      ? requestedTab
      : lessorActionCount > 0 && renterActionCount === 0
        ? "lending"
        : "renting";

  const tabLabel = (label: string, n: number) =>
    n > 0 ? t("tabs.withCount", { label, count: n }) : label;

  const coordinationFor = (b: Row, party: "renter" | "owner"): Coordination | null =>
    COORDINATION_REVEALED_STATUSES.has(b.status)
      ? {
          title: t("coordination.title"),
          phoneLabel: t("coordination.phoneOf", { party: t(`coordination.${party}`) }),
          phone: b.counterpartPhone,
          locationLabel: t("coordination.meetingPoint"),
          location: b.locationExact ?? t("coordination.notProvided"),
          notProvided: t("coordination.notProvided"),
        }
      : null;

  const priceLine = (b: Row) => (
    <>
      <span className="font-semibold text-foreground">{formatShekels(b.rentalFee)}</span>{" "}
      {t("row.total")}
      {Number(b.depositAmount) > 0 && (
        <> · {t("row.deposit", { amount: formatShekels(b.depositAmount) })}</>
      )}
    </>
  );

  const renterActions = (b: Row): ReactNode => {
    const items: ReactNode[] = [];
    if (b.status === "confirmed")
      items.push(
        confirmedByMe(confirmedPickupBy, b.id) ? (
          <StatusNote key="pickup" icon={Clock}>
            {t("waitingPickupOther")}
          </StatusNote>
        ) : (
          <ConfirmEventForm key="pickup" bookingId={b.id} kind="pickup" />
        ),
      );
    if (b.status === "picked_up")
      items.push(
        confirmedByMe(confirmedReturnBy, b.id) ? (
          <StatusNote key="return" icon={Clock}>
            {t("waitingReturnOther")}
          </StatusNote>
        ) : (
          <ConfirmEventForm key="return" bookingId={b.id} kind="return" />
        ),
      );
    if (b.status === "completed")
      items.push(
        reviewedByMe.has(b.id) ? (
          <StatusNote key="review" icon={CheckCircle2}>
            {t("alreadyReviewed")}
          </StatusNote>
        ) : (
          <ReviewForm key="review" bookingId={b.id} />
        ),
      );
    if (RENTER_CANCELLABLE_STATUSES.has(b.status))
      items.push(<CancelButton key="cancel" bookingId={b.id} role="renter" />);
    return items.length ? items : null;
  };

  const lessorActions = (b: Row): ReactNode => {
    const items: ReactNode[] = [];
    if (b.status === "requested") items.push(<BookingActions key="decide" bookingId={b.id} />);
    if (b.status === "confirmed")
      items.push(
        confirmedByMe(confirmedPickupBy, b.id) ? (
          <StatusNote key="pickup" icon={Clock}>
            {t("waitingPickupOther")}
          </StatusNote>
        ) : (
          <ConfirmEventForm key="pickup" bookingId={b.id} kind="pickup" />
        ),
      );
    if (b.status === "picked_up") {
      items.push(
        confirmedByMe(confirmedReturnBy, b.id) ? (
          <StatusNote key="return" icon={Clock}>
            {t("waitingReturnOther")}
          </StatusNote>
        ) : (
          <ConfirmEventForm key="return" bookingId={b.id} kind="return" />
        ),
      );
      items.push(<LateReturnButton key="late" bookingId={b.id} />);
    }
    if (b.status === "returned") items.push(<DamageClaimForm key="damage" bookingId={b.id} />);
    if (b.status === "completed")
      items.push(
        reviewedByMe.has(b.id) ? (
          <StatusNote key="review" icon={CheckCircle2}>
            {t("alreadyReviewed")}
          </StatusNote>
        ) : (
          <ReviewForm key="review" bookingId={b.id} />
        ),
      );
    if (b.status === "confirmed")
      items.push(<CancelButton key="cancel" bookingId={b.id} role="lessor" />);
    return items.length ? items : null;
  };

  const rows = tab === "renting" ? asRenter : asLessor;
  const renderRow = (b: Row) => {
    const isRenter = tab === "renting";
    const hintStatuses = isRenter ? RENTER_HINT_STATUSES : LESSOR_HINT_STATUSES;
    return (
      <BookingRow
        key={b.id}
        listingId={b.listingId}
        listingTitle={b.listingTitle}
        photo={b.listingPhotos[0] ?? null}
        status={b.status}
        statusLabel={statusLabel(b.status)}
        dates={formatDateRange(b.startDate, b.endDate, locale)}
        priceLine={priceLine(b)}
        hint={
          hintStatuses.has(b.status)
            ? t(`hints.${isRenter ? "renter" : "lessor"}.${b.status}`)
            : null
        }
        coordination={coordinationFor(b, isRenter ? "owner" : "renter")}
        actions={isRenter ? renterActions(b) : lessorActions(b)}
      />
    );
  };

  const grouped: Record<Group, Row[]> = { action: [], active: [], past: [] };
  for (const b of rows) grouped[groupFor(b, tab)].push(b);

  return (
    <Container className="flex flex-col gap-8 py-8 sm:py-12">
      <PageHeader title={t("title")} description={t("description")} />

      <Tabs
        label={t("tabs.label")}
        items={[
          {
            href: "/bookings?tab=renting",
            label: tabLabel(t("tabs.renting"), renterActionCount),
            active: tab === "renting",
          },
          {
            href: "/bookings?tab=lending",
            label: tabLabel(t("tabs.lending"), lessorActionCount),
            active: tab === "lending",
          },
        ]}
      />

      <div className="flex max-w-3xl flex-col gap-10">
        {tab === "lending" && lessorCancelledCount.total > 0 && (
          <p className="text-sm text-muted-foreground">
            {t("lessorCancelledCount", { count: lessorCancelledCount.total })}
          </p>
        )}

        {rows.length === 0 ? (
          tab === "renting" ? (
            <EmptyState
              icon={PackageSearch}
              title={t("empty.rentingTitle")}
              description={t("empty.rentingBody")}
              actionHref="/listings"
              actionLabel={t("renterSection.browseCta")}
            />
          ) : (
            <EmptyState
              icon={Inbox}
              title={t("empty.lendingTitle")}
              description={t("empty.lendingBody")}
              actionHref="/listings/new"
              actionLabel={t("empty.lendingCta")}
            />
          )
        ) : (
          <>
            {grouped.action.length > 0 ? (
              <GroupSection title={t("groups.action")} count={grouped.action.length}>
                {grouped.action.map(renderRow)}
              </GroupSection>
            ) : (
              <StatusNote icon={CheckCircle2}>{t("groups.allCaughtUp")}</StatusNote>
            )}
            {grouped.active.length > 0 && (
              <GroupSection title={t("groups.active")} count={grouped.active.length}>
                {grouped.active.map(renderRow)}
              </GroupSection>
            )}
            {grouped.past.length > 0 && (
              <GroupSection title={t("groups.past")} count={grouped.past.length}>
                {grouped.past.map(renderRow)}
              </GroupSection>
            )}
          </>
        )}
      </div>
    </Container>
  );
}

import { avg, count, eq, sql } from "drizzle-orm";
import { CalendarDays, ChevronRight, MapPin, ShieldCheck, type LucideIcon } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { withNext } from "@/app/(auth)/safe-next";
import { requirePhoneVerified } from "@/lib/auth/guards";
import { Container } from "@/components/ui/container";
import { Divider } from "@/components/ui/divider";
import { GlyphAvatar } from "@/components/ui/glyph-avatar";
import { RatingInline } from "@/components/ui/rating-stars";
import type { CategorySchemaDefinition } from "@/lib/categories";
import { resolveIcon } from "@/lib/icons";
import { getDb } from "@/lib/db";
import { formatShekels } from "@/lib/format";
import { categories, listings, reviews } from "@/lib/schema";
import { createClient } from "@/lib/supabase/server";
import { BookingPanel, type BookingState } from "./booking-panel";
import { PhotoGallery } from "./photo-gallery";

// Today in Israel as YYYY-MM-DD — only a UI `min` for the date pickers; the
// server action does its own validation.
function israelToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem",
  }).format(new Date());
}

const sectionTitle = "text-xl font-semibold text-foreground sm:text-[1.375rem]";

// Public listing detail. Critical: the select below must never include
// listings.locationExact — that column is private until a booking is
// confirmed (Phase 4+, doesn't exist yet). Select only named columns, never
// `select *`, so there is nothing to accidentally leak to the client.
export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const db = getDb();
  const [listing] = await db
    .select({
      id: listings.id,
      ownerId: listings.ownerId,
      title: listings.title,
      description: listings.description,
      photos: listings.photos,
      pricePerDay: listings.pricePerDay,
      minRentalDays: listings.minRentalDays,
      depositAmount: listings.depositAmount,
      locationArea: listings.locationArea,
      attributes: listings.attributes,
      status: listings.status,
      categoryNameHe: categories.nameHe,
      categoryNameEn: categories.nameEn,
      schemaDefinition: categories.schemaDefinition,
    })
    .from(listings)
    .innerJoin(categories, eq(listings.categoryId, categories.id))
    .where(eq(listings.id, id))
    .limit(1);

  if (!listing) notFound();

  // Fire-and-forget: a plain view counter for the "booking rate from views"
  // pilot metric — not an analytics pipeline, just a column increment.
  void db
    .update(listings)
    .set({ viewCount: sql`${listings.viewCount} + 1` })
    .where(eq(listings.id, id));

  const [ownerRating] = await db
    .select({ average: avg(reviews.rating), total: count() })
    .from(reviews)
    .where(eq(reviews.targetId, listing.ownerId));

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const phoneVerified = user ? await requirePhoneVerified(user.id) : false;

  const t = await getTranslations("listingsDetail");
  const locale = await getLocale();
  const categoryName =
    locale === "en" ? listing.categoryNameEn : listing.categoryNameHe;

  const fields = (listing.schemaDefinition as CategorySchemaDefinition).fields;
  const attributes = listing.attributes as Record<
    string,
    string | number | boolean
  >;
  const visibleFields = fields.filter((f) => attributes[f.key] !== undefined);
  const displayValue = (v: string | number | boolean) =>
    typeof v === "boolean" ? (v ? t("yes") : t("no")) : String(v);

  // Same decision chain as before, now just named.
  const bookingState: BookingState =
    listing.status !== "published"
      ? "notBookable"
      : !user
        ? "signIn"
        : listing.ownerId === user.id
          ? "own"
          : !phoneVerified
            ? "verifyPhone"
            : "form";
  const returnTo = `/listings/${listing.id}`;

  const hasReviews = ownerRating.total > 0;
  const average = Number(ownerRating.average);
  const deposit = Number(listing.depositAmount);

  return (
    <main className="flex flex-1 flex-col pb-16">
      <Container className="flex flex-col gap-6 pt-0 lg:pt-8">
        {/* Mobile: gallery first, edge to edge (like Airbnb). Desktop: title first. */}
        <div className="order-2 flex flex-col gap-2 lg:order-1">
          {/* title/description are user-generated content — rendered exactly as authored, never translated */}
          <h1 className="text-[1.625rem] font-semibold tracking-tight text-foreground sm:text-[2rem]">
            {listing.title}
          </h1>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
            <span>{categoryName}</span>
            <span aria-hidden>·</span>
            <span>{listing.locationArea}</span>
            {hasReviews && (
              <>
                <span aria-hidden>·</span>
                <Link
                  href={`/users/${listing.ownerId}`}
                  className="underline-offset-4 hover:underline"
                >
                  <RatingInline
                    rating={average}
                    count={ownerRating.total}
                    label={t("ownerRatingLabel", {
                      rating: average.toFixed(1),
                      count: ownerRating.total,
                    })}
                  />
                </Link>
              </>
            )}
          </p>
        </div>

        <div className="order-1 lg:order-2">
          <PhotoGallery photos={listing.photos} title={listing.title} />
        </div>

        <div className="order-3 grid gap-12 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16 xl:gap-24">
          <div className="flex min-w-0 flex-col">
            <Link
              href={`/users/${listing.ownerId}`}
              className="group -mx-3 flex items-center gap-4 rounded-xl px-3 py-2 transition-colors hover:bg-surface-muted"
            >
              <GlyphAvatar size="lg" />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="font-semibold text-foreground">
                  {t("ownerLabel")}
                </span>
                {hasReviews ? (
                  <RatingInline
                    rating={average}
                    count={ownerRating.total}
                    label={t("ownerRatingLabel", {
                      rating: average.toFixed(1),
                      count: ownerRating.total,
                    })}
                  />
                ) : (
                  <span className="text-sm text-muted-foreground">
                    {t("noReviews")}
                  </span>
                )}
              </span>
              <span className="flex items-center gap-1 text-sm font-medium text-foreground">
                <span className="hidden sm:inline">{t("viewProfile")}</span>
                <ChevronRight
                  size={18}
                  strokeWidth={1.75}
                  aria-hidden
                  className="rtl:-scale-x-100"
                />
              </span>
            </Link>

            <Divider spacing="lg" />

            <dl className="grid gap-5 sm:grid-cols-3 sm:gap-4">
              <Fact
                icon={CalendarDays}
                label={t("factMinDays")}
                value={t("minDaysValue", { days: listing.minRentalDays })}
              />
              <Fact
                icon={ShieldCheck}
                label={t("factDeposit")}
                value={
                  deposit > 0 ? formatShekels(deposit) : t("noDepositShort")
                }
              />
              <Fact icon={MapPin} label={t("factArea")} value={listing.locationArea} />
            </dl>

            <Divider spacing="lg" />

            <section
              aria-labelledby="about-heading"
              className="flex flex-col gap-4"
            >
              <h2 id="about-heading" className={sectionTitle}>
                {t("aboutTitle")}
              </h2>
              <p className="max-w-[68ch] whitespace-pre-wrap text-base leading-relaxed text-foreground">
                {listing.description}
              </p>
            </section>

            {/* field labels are category-schema chrome authored in Hebrew at seed time (see CLAUDE.md
                Phase 1) — left as-authored, not run through the message catalog; attribute VALUES are
                whatever the listing owner entered and must never be treated as translatable either. */}
            {visibleFields.length > 0 && (
              <>
                <Divider spacing="lg" />
                <section
                  aria-labelledby="details-heading"
                  className="flex flex-col gap-4"
                >
                  <h2 id="details-heading" className={sectionTitle}>
                    {t("detailsTitle")}
                  </h2>
                  <dl className="grid gap-x-10 gap-y-1 sm:grid-cols-2">
                    {visibleFields.map((f) => {
                      const Icon = resolveIcon(f.icon);
                      return (
                        <div key={f.key} className="flex items-center gap-4 py-3">
                          <Icon size={24} strokeWidth={1.5} aria-hidden className="shrink-0 text-foreground" />
                          <div className="flex min-w-0 flex-col">
                            <dt className="text-sm text-muted-foreground">{f.label}</dt>
                            <dd className="truncate font-medium text-foreground">
                              {displayValue(attributes[f.key])}
                            </dd>
                          </div>
                        </div>
                      );
                    })}
                  </dl>
                </section>
              </>
            )}

            <Divider spacing="lg" />

            <section
              aria-labelledby="how-heading"
              className="flex flex-col gap-5"
            >
              <h2 id="how-heading" className={sectionTitle}>
                {t("howItWorksTitle")}
              </h2>
              <ol className="grid gap-5 sm:grid-cols-2">
                {(["step1", "step2", "step3", "step4"] as const).map(
                  (step, i) => (
                    <li key={step} className="flex gap-3">
                      <span
                        aria-hidden
                        className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border text-sm font-semibold tabular-nums text-foreground"
                      >
                        {i + 1}
                      </span>
                      <span className="flex flex-col gap-0.5">
                        <span className="font-medium text-foreground">
                          {t(`howItWorks.${step}Title`)}
                        </span>
                        <span className="text-sm text-muted-foreground">
                          {t(`howItWorks.${step}Body`)}
                        </span>
                      </span>
                    </li>
                  ),
                )}
              </ol>
            </section>
          </div>

          <aside aria-label={t("bookingAside")}>
            <BookingPanel
              state={bookingState}
              listingId={listing.id}
              pricePerDay={listing.pricePerDay}
              minRentalDays={listing.minRentalDays}
              depositAmount={listing.depositAmount}
              today={israelToday()}
              signInHref={withNext("/sign-in", returnTo)}
              verifyHref={withNext("/onboarding/phone", returnTo)}
            />
          </aside>
        </div>
      </Container>
    </main>
  );
}

function Fact({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <Icon size={22} strokeWidth={1.5} aria-hidden className="mt-0.5 shrink-0 text-foreground" />
      <div className="flex min-w-0 flex-col gap-0.5">
        <dt className="text-sm text-muted-foreground">{label}</dt>
        <dd className="truncate font-semibold tabular-nums text-foreground">{value}</dd>
      </div>
    </div>
  );
}

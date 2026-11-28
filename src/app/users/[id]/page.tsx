import { and, avg, count, desc, eq } from "drizzle-orm";
import { BadgeCheck, Star } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { GlyphAvatar } from "@/components/ui/glyph-avatar";
import { ListingCard } from "@/components/ui/listing-card";
import { RatingStars } from "@/components/ui/rating-stars";
import { getDb } from "@/lib/db";
import { formatDate, formatMonthYear, formatShekels } from "@/lib/format";
import { categories, listings, reviews, users } from "@/lib/schema";

const sectionTitle = "text-xl font-semibold text-foreground sm:text-[1.375rem]";

// Public profile — no auth required, like a listing page. Shows the
// aggregate rating (average + count of reviews where targetId = this user),
// the individual reviews left about them, when they joined, which checks
// they've passed, and their published listings. Read-only, named columns
// only: no phone, no ID photo, never listings.locationExact.
export default async function UserProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const db = getDb();
  const [user] = await db
    .select({
      id: users.id,
      createdAt: users.createdAt,
      phoneVerified: users.phoneVerified,
      idVerified: users.idVerified,
    })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);
  if (!user) notFound();

  const [agg] = await db
    .select({ average: avg(reviews.rating), total: count() })
    .from(reviews)
    .where(eq(reviews.targetId, id));

  const reviewRows = await db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      comment: reviews.comment,
      createdAt: reviews.createdAt,
    })
    .from(reviews)
    .where(eq(reviews.targetId, id))
    .orderBy(desc(reviews.createdAt));

  const userListings = await db
    .select({
      id: listings.id,
      title: listings.title,
      pricePerDay: listings.pricePerDay,
      locationArea: listings.locationArea,
      photos: listings.photos,
      categoryNameHe: categories.nameHe,
      categoryNameEn: categories.nameEn,
    })
    .from(listings)
    .innerJoin(categories, eq(listings.categoryId, categories.id))
    .where(and(eq(listings.ownerId, id), eq(listings.status, "published")))
    .orderBy(desc(listings.createdAt));

  const t = await getTranslations("users.profile");
  const tCommon = await getTranslations("common");
  const locale = await getLocale();
  const hasReviews = agg.total > 0;
  const average = Number(agg.average);

  return (
    <main className="flex flex-1 flex-col pb-16">
      <Container className="grid gap-10 pt-8 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-16 lg:pt-12">
        <div>
          <Card
            padding="lg"
            className="flex flex-col gap-6 lg:sticky lg:top-28"
          >
            <div className="flex items-center gap-5 lg:flex-col lg:items-center lg:text-center">
              <GlyphAvatar size="xl" />
              <div className="flex flex-col gap-1">
                <h1 className="text-[1.625rem] font-semibold tracking-tight text-foreground">
                  {t("title")}
                </h1>
                <p className="text-sm text-muted-foreground">
                  {t("memberSince", {
                    date: formatMonthYear(user.createdAt, locale),
                  })}
                </p>
              </div>
            </div>

            <div className="border-t border-border pt-6">
              {hasReviews ? (
                <div className="flex items-center gap-4">
                  <p className="text-[2rem] font-semibold leading-none tabular-nums text-foreground">
                    {average.toFixed(1)}
                  </p>
                  <div className="flex flex-col gap-1">
                    <RatingStars rating={average} size={16} />
                    <p className="text-sm text-muted-foreground">
                      {t("reviewCount", { count: agg.total })}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {t("noReviews")}
                </p>
              )}
            </div>

            {(user.phoneVerified || user.idVerified) && (
              <ul className="flex flex-col gap-3 border-t border-border pt-6 text-sm text-foreground">
                {user.phoneVerified && <Verified label={t("phoneVerified")} />}
                {user.idVerified && <Verified label={t("idVerified")} />}
              </ul>
            )}
          </Card>
        </div>

        <div className="flex min-w-0 flex-col gap-12">
          {userListings.length > 0 && (
            <section
              aria-labelledby="listings-heading"
              className="flex flex-col gap-6"
            >
              <h2 id="listings-heading" className={sectionTitle}>
                {t("listingsTitle")}
              </h2>
              <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
                {userListings.map((l) => (
                  <li key={l.id}>
                    {/* title is user-generated content — rendered exactly as authored, never translated */}
                    <ListingCard
                      href={`/listings/${l.id}`}
                      title={l.title}
                      imageUrl={l.photos[0] ?? null}
                      subtitle={l.locationArea}
                      price={formatShekels(l.pricePerDay)}
                      perDayLabel={tCommon("perDay")}
                      badge={
                        locale === "en" ? l.categoryNameEn : l.categoryNameHe
                      }
                    />
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section
            aria-labelledby="reviews-heading"
            className="flex flex-col gap-2"
          >
            <h2 id="reviews-heading" className={sectionTitle}>
              {t("reviewsTitle")}
            </h2>
            {hasReviews ? (
              <ul className="flex flex-col">
                {reviewRows.map((r) => (
                  <li
                    key={r.id}
                    className="flex flex-col gap-2 border-b border-border-subtle py-6 last:border-b-0"
                  >
                    <div className="flex items-center gap-3">
                      <RatingStars rating={r.rating} size={14} />
                      <span className="text-sm text-muted-foreground">
                        {formatDate(r.createdAt, locale)}
                      </span>
                    </div>
                    {/* comment is user-generated content — rendered exactly as authored, never translated */}
                    {r.comment && (
                      <p className="max-w-[68ch] whitespace-pre-wrap text-base leading-relaxed text-foreground">
                        {r.comment}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={Star}
                title={t("noReviews")}
                description={t("noReviewsHint")}
                className="mt-4"
              />
            )}
          </section>
        </div>
      </Container>
    </main>
  );
}

function Verified({ label }: { label: string }) {
  return (
    <li className="flex items-center gap-2.5">
      <BadgeCheck
        size={20}
        strokeWidth={1.5}
        aria-hidden
        className="text-success"
      />
      {label}
    </li>
  );
}

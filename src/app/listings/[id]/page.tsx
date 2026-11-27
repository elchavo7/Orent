import { avg, count, eq, sql } from "drizzle-orm";
import { ImageOff, ShieldAlert } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { requirePhoneVerified } from "@/lib/auth/guards";
import { buttonClassName } from "@/components/ui/button";
import { RatingStars } from "@/components/ui/rating-stars";
import { getDb } from "@/lib/db";
import { categories, listings, reviews } from "@/lib/schema";
import { createClient } from "@/lib/supabase/server";
import { RequestBookingForm } from "./request-booking-form";

// Drops trailing ".00" for whole numbers but keeps cents otherwise, so ₪
// amounts read consistently with the browse grid.
function formatPrice(value: string | number): string {
  const n = typeof value === "string" ? Number(value) : value;
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
}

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
  const categoryName = locale === "en" ? listing.categoryNameEn : listing.categoryNameHe;

  const fields = (listing.schemaDefinition as { fields: { key: string; label: string }[] }).fields;
  const attributes = listing.attributes as Record<string, string | number | boolean>;
  const visibleFields = fields.filter((f) => attributes[f.key] !== undefined);

  return (
    <main className="flex flex-1 flex-col items-center gap-4 p-16">
      {/* title/description are user-generated content — rendered exactly as authored, never translated */}
      <h1 className="text-2xl font-semibold">{listing.title}</h1>
      <p className="text-sm text-muted-foreground">
        {categoryName} · {listing.locationArea}
      </p>
      <Link
        href={`/users/${listing.ownerId}`}
        className="flex items-center gap-1.5 text-sm text-muted-foreground underline-offset-2 hover:underline"
      >
        {ownerRating.total > 0 ? (
          <>
            <RatingStars rating={Number(ownerRating.average)} size={14} />
            <span>
              {t("ownerRating", { rating: Number(ownerRating.average).toFixed(1), count: ownerRating.total })}
            </span>
          </>
        ) : (
          <span>{t("ownerNoReviews")}</span>
        )}
      </Link>

      {listing.photos.length > 0 ? (
        <div className="flex w-full max-w-md flex-wrap gap-2">
          {listing.photos.map((url) => (
            // eslint-disable-next-line @next/next/no-img-element -- public storage URL
            <img
              key={url}
              src={url}
              alt=""
              className="h-48 w-48 rounded-md border border-border object-cover"
            />
          ))}
        </div>
      ) : (
        <div className="flex h-48 w-48 items-center justify-center rounded-md border border-border bg-surface-muted">
          <ImageOff className="h-6 w-6 text-muted-foreground" strokeWidth={1.5} />
        </div>
      )}

      <p className="max-w-md whitespace-pre-wrap text-foreground">{listing.description}</p>

      <div className="flex w-full max-w-md flex-col gap-1">
        <p className="text-lg font-semibold tabular-nums text-foreground">
          {t("priceLine", { price: formatPrice(listing.pricePerDay), days: listing.minRentalDays })}
        </p>
        {Number(listing.depositAmount) > 0 && (
          <p className="text-sm tabular-nums text-muted-foreground">
            {t("deposit", { amount: formatPrice(listing.depositAmount) })}
          </p>
        )}
      </div>

      {/* field labels are category-schema chrome authored in Hebrew at seed time (see CLAUDE.md
          Phase 1) — left as-authored, not run through the message catalog; attribute VALUES are
          whatever the listing owner entered and must never be treated as translatable either. */}
      {visibleFields.length > 0 && (
        <dl className="grid w-full max-w-md grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-lg border border-border bg-surface p-4 text-sm">
          {visibleFields.map((f) => (
            <Fragment key={f.key}>
              <dt className="text-muted-foreground">{f.label}</dt>
              <dd className="font-medium text-foreground">{String(attributes[f.key])}</dd>
            </Fragment>
          ))}
        </dl>
      )}

      {listing.status !== "published" ? null : !user ? (
        <Link href="/sign-in" className={buttonClassName("primary", "w-full max-w-md")}>
          {t("signInToBook")}
        </Link>
      ) : listing.ownerId === user.id ? (
        <p className="w-full max-w-md rounded-md border border-border bg-surface-muted px-4 py-3 text-sm text-muted-foreground">
          {t("ownListing")}
        </p>
      ) : !phoneVerified ? (
        <Link
          href="/onboarding/phone"
          className="flex w-full max-w-md items-center gap-2 rounded-md border border-warning/30 bg-warning-muted px-4 py-3 text-sm font-medium text-warning transition-colors hover:bg-warning/20"
        >
          <ShieldAlert className="h-4 w-4 shrink-0" strokeWidth={1.5} />
          {t("verifyPhonePrompt")}
        </Link>
      ) : (
        <div className="w-full max-w-md rounded-lg border border-border bg-surface p-4">
          <RequestBookingForm listingId={listing.id} />
        </div>
      )}
    </main>
  );
}

import { avg, count, eq, sql } from "drizzle-orm";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePhoneVerified } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { categories, listings, reviews } from "@/lib/schema";
import { createClient } from "@/lib/supabase/server";
import { RequestBookingForm } from "./request-booking-form";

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

  return (
    <main className="flex flex-1 flex-col items-center gap-4 p-16">
      {/* title/description are user-generated content — rendered exactly as authored, never translated */}
      <h1 className="text-2xl font-semibold">{listing.title}</h1>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        {categoryName} · {listing.locationArea}
      </p>
      <Link href={`/users/${listing.ownerId}`} className="text-sm underline">
        {ownerRating.total > 0
          ? t("ownerRating", { rating: Number(ownerRating.average).toFixed(1), count: ownerRating.total })
          : t("ownerNoReviews")}
      </Link>
      {listing.photos.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {listing.photos.map((url) => (
            // eslint-disable-next-line @next/next/no-img-element -- public storage URL
            <img key={url} src={url} alt="" className="h-48 w-48 rounded object-cover" />
          ))}
        </div>
      )}
      <p className="max-w-md whitespace-pre-wrap">{listing.description}</p>
      <p>{t("priceLine", { price: listing.pricePerDay, days: listing.minRentalDays })}</p>
      {Number(listing.depositAmount) > 0 && (
        <p>{t("deposit", { amount: listing.depositAmount })}</p>
      )}

      {/* field labels are category-schema chrome authored in Hebrew at seed time (see CLAUDE.md
          Phase 1) — left as-authored, not run through the message catalog; attribute VALUES are
          whatever the listing owner entered and must never be treated as translatable either. */}
      <ul className="flex w-full max-w-md flex-col gap-1 text-sm">
        {fields
          .filter((f) => attributes[f.key] !== undefined)
          .map((f) => (
            <li key={f.key}>
              {f.label}: {String(attributes[f.key])}
            </li>
          ))}
      </ul>

      {listing.status !== "published" ? null : !user ? (
        <Link
          href="/sign-in"
          className="rounded bg-zinc-900 px-3 py-2 text-white dark:bg-zinc-100 dark:text-zinc-900"
        >
          {t("signInToBook")}
        </Link>
      ) : listing.ownerId === user.id ? (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">{t("ownListing")}</p>
      ) : !phoneVerified ? (
        <Link href="/onboarding/phone" className="underline">
          {t("verifyPhonePrompt")}
        </Link>
      ) : (
        <RequestBookingForm listingId={listing.id} />
      )}
    </main>
  );
}

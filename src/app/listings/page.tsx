import { and, eq, gte, ilike, lte, type SQL } from "drizzle-orm";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { getDb } from "@/lib/db";
import { categories, listings } from "@/lib/schema";

// Public browse — published listings only, never selects location_exact
// (see CLAUDE.md Phase 3 location-privacy requirement). The start/end date
// filter is UI-only for now: booking/availability tables don't exist until
// Phase 4, so there is nothing yet to exclude overlapping listings against.
export default async function ListingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const categoryId = params.category ? Number(params.category) : undefined;
  const area = typeof params.area === "string" ? params.area.trim() : "";
  const priceMin = typeof params.priceMin === "string" ? params.priceMin.trim() : "";
  const priceMax = typeof params.priceMax === "string" ? params.priceMax.trim() : "";

  const conditions: SQL[] = [eq(listings.status, "published")];
  if (categoryId) conditions.push(eq(listings.categoryId, categoryId));
  if (area) conditions.push(ilike(listings.locationArea, `%${area}%`));
  if (priceMin) conditions.push(gte(listings.pricePerDay, priceMin));
  if (priceMax) conditions.push(lte(listings.pricePerDay, priceMax));

  const db = getDb();
  const allCategories = await db
    .select({ id: categories.id, nameHe: categories.nameHe, nameEn: categories.nameEn })
    .from(categories);

  const results = await db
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
    .where(and(...conditions));

  const t = await getTranslations("listingsBrowse");
  const locale = await getLocale();
  const categoryName = (c: { nameHe: string; nameEn: string }) =>
    locale === "en" ? c.nameEn : c.nameHe;

  return (
    <main className="flex flex-1 flex-col items-center gap-6 p-16">
      <h1 className="text-2xl font-semibold">{t("title")}</h1>

      <form method="get" className="flex w-full max-w-3xl flex-wrap gap-3">
        <select name="category" defaultValue={params.category ?? ""} className="rounded border border-zinc-300 px-3 py-2 dark:border-zinc-700">
          <option value="">{t("filters.allCategories")}</option>
          {allCategories.map((c) => (
            <option key={c.id} value={c.id}>
              {categoryName(c)}
            </option>
          ))}
        </select>
        <input
          name="area"
          placeholder={t("filters.area")}
          defaultValue={params.area ?? ""}
          className="rounded border border-zinc-300 px-3 py-2 dark:border-zinc-700"
        />
        <input
          name="priceMin"
          type="number"
          placeholder={t("filters.priceMin")}
          defaultValue={params.priceMin ?? ""}
          className="rounded border border-zinc-300 px-3 py-2 dark:border-zinc-700"
        />
        <input
          name="priceMax"
          type="number"
          placeholder={t("filters.priceMax")}
          defaultValue={params.priceMax ?? ""}
          className="rounded border border-zinc-300 px-3 py-2 dark:border-zinc-700"
        />
        <input
          name="startDate"
          type="date"
          title={t("filters.availabilityTitle")}
          defaultValue={params.startDate ?? ""}
          className="rounded border border-zinc-300 px-3 py-2 dark:border-zinc-700"
        />
        <input
          name="endDate"
          type="date"
          title={t("filters.availabilityTitle")}
          defaultValue={params.endDate ?? ""}
          className="rounded border border-zinc-300 px-3 py-2 dark:border-zinc-700"
        />
        <button
          type="submit"
          className="rounded bg-zinc-900 px-3 py-2 text-white dark:bg-zinc-100 dark:text-zinc-900"
        >
          {t("filters.submit")}
        </button>
      </form>
      <p className="text-xs text-zinc-500">{t("availabilityNote")}</p>

      {results.length === 0 && <p>{t("empty")}</p>}
      <ul className="grid w-full max-w-3xl grid-cols-1 gap-4 sm:grid-cols-2">
        {results.map((listing) => (
          <li key={listing.id} className="rounded border border-zinc-300 p-4 dark:border-zinc-700">
            <Link href={`/listings/${listing.id}`} className="flex flex-col gap-2">
              {listing.photos[0] && (
                // eslint-disable-next-line @next/next/no-img-element -- public storage URL
                <img src={listing.photos[0]} alt="" className="h-40 w-full rounded object-cover" />
              )}
              {/* title is user-generated content — rendered exactly as authored, never translated */}
              <span className="font-medium">{listing.title}</span>
              <span className="text-sm text-zinc-600 dark:text-zinc-400">
                {locale === "en" ? listing.categoryNameEn : listing.categoryNameHe} ·{" "}
                {listing.locationArea}
              </span>
              <span>
                ₪{listing.pricePerDay} {t("perDay")}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}

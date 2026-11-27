import { and, eq, gte, ilike, lte, type SQL } from "drizzle-orm";
import { ImageOff, Search, SearchX } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { getDb } from "@/lib/db";
import { categories, listings } from "@/lib/schema";

// Public browse — published listings only, never selects location_exact
// (see CLAUDE.md Phase 3 location-privacy requirement). The start/end date
// filter is UI-only for now: booking/availability tables don't exist until
// Phase 4, so there is nothing yet to exclude overlapping listings against.

// Drops trailing ".00" for whole numbers but keeps cents otherwise, so ₪
// amounts read consistently across the browse grid without noisy zeros.
function formatPrice(value: string | number): string {
  const n = typeof value === "string" ? Number(value) : value;
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
}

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

      <form
        method="get"
        className="flex w-full max-w-3xl flex-col gap-4 rounded-lg border border-border bg-surface-muted p-4"
      >
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex min-w-40 flex-1 flex-col gap-1">
            <Label htmlFor="category">{t("filters.category")}</Label>
            <Select id="category" name="category" defaultValue={params.category ?? ""}>
              <option value="">{t("filters.allCategories")}</option>
              {allCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {categoryName(c)}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex min-w-40 flex-1 flex-col gap-1">
            <Label htmlFor="area">{t("filters.area")}</Label>
            <Input id="area" name="area" defaultValue={params.area ?? ""} />
          </div>
          <div className="flex gap-2">
            <div className="flex w-28 flex-col gap-1">
              <Label htmlFor="priceMin">{t("filters.priceMin")}</Label>
              <Input
                id="priceMin"
                name="priceMin"
                type="number"
                min="0"
                inputMode="decimal"
                defaultValue={params.priceMin ?? ""}
              />
            </div>
            <div className="flex w-28 flex-col gap-1">
              <Label htmlFor="priceMax">{t("filters.priceMax")}</Label>
              <Input
                id="priceMax"
                name="priceMax"
                type="number"
                min="0"
                inputMode="decimal"
                defaultValue={params.priceMax ?? ""}
              />
            </div>
          </div>
          <div className="flex gap-2">
            <div className="flex w-36 flex-col gap-1">
              <Label htmlFor="startDate">{t("filters.startDate")}</Label>
              <Input
                id="startDate"
                name="startDate"
                type="date"
                title={t("filters.availabilityTitle")}
                defaultValue={params.startDate ?? ""}
              />
            </div>
            <div className="flex w-36 flex-col gap-1">
              <Label htmlFor="endDate">{t("filters.endDate")}</Label>
              <Input
                id="endDate"
                name="endDate"
                type="date"
                title={t("filters.availabilityTitle")}
                defaultValue={params.endDate ?? ""}
              />
            </div>
          </div>
          <Button type="submit">
            <Search className="h-4 w-4" strokeWidth={1.5} />
            {t("filters.submit")}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">{t("availabilityNote")}</p>
      </form>

      {results.length === 0 ? (
        <div className="flex w-full max-w-3xl flex-col items-center gap-2 rounded-lg border border-dashed border-border bg-surface p-10 text-center">
          <SearchX className="h-8 w-8 text-muted-foreground" strokeWidth={1.5} />
          <p className="font-medium text-foreground">{t("empty")}</p>
          <p className="text-sm text-muted-foreground">{t("emptyHint")}</p>
        </div>
      ) : (
        <ul className="grid w-full max-w-3xl grid-cols-1 gap-4 sm:grid-cols-2">
          {results.map((listing) => (
            <li
              key={listing.id}
              className="overflow-hidden rounded-lg border border-border bg-surface transition-colors hover:border-foreground/30"
            >
              <Link href={`/listings/${listing.id}`} className="flex flex-col">
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-muted">
                  {listing.photos[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element -- public storage URL
                    <img
                      src={listing.photos[0]}
                      alt=""
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <ImageOff className="h-6 w-6 text-muted-foreground" strokeWidth={1.5} />
                    </div>
                  )}
                </div>
                <div className="flex flex-col gap-1 p-4">
                  {/* title is user-generated content — rendered exactly as authored, never translated */}
                  <span className="font-medium text-foreground">{listing.title}</span>
                  <span className="text-sm text-muted-foreground">
                    {locale === "en" ? listing.categoryNameEn : listing.categoryNameHe} ·{" "}
                    {listing.locationArea}
                  </span>
                  <span className="text-lg font-semibold tabular-nums text-foreground">
                    ₪{formatPrice(listing.pricePerDay)}{" "}
                    <span className="text-sm font-normal text-muted-foreground">{t("perDay")}</span>
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

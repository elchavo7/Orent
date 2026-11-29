import { and, eq, gte, ilike, lte, type SQL } from "drizzle-orm";
import { LayoutGrid, SearchX, X } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { LISTING_GRID, ListingCard } from "@/components/ui/listing-card";
import type { CategorySchemaDefinition } from "@/lib/categories";
import { getDb } from "@/lib/db";
import { resolveIcon } from "@/lib/icons";
import {
  formatDate,
  formatDateRange,
  formatPrice,
  formatShekels,
} from "@/lib/format";
import { categories, listings } from "@/lib/schema";
import { CategoryTabs } from "../_components/category-chips";
import {
  ListingFilters,
  type FilterValues,
} from "../_components/listing-filters";

// Public browse — published listings only, never selects location_exact
// (see CLAUDE.md Phase 3 location-privacy requirement). The start/end date
// filter is UI-only for now: booking/availability tables don't exist until
// Phase 4, so there is nothing yet to exclude overlapping listings against.

type ParamName = keyof FilterValues;

// /listings?… with `overrides` applied; an empty override drops the param.
function browseHref(values: FilterValues, overrides: Partial<FilterValues>) {
  const next = { ...values, ...overrides };
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(next)) if (v) qs.set(k, v);
  const s = qs.toString();
  return s ? `/listings?${s}` : "/listings";
}

export default async function ListingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const categoryId = params.category ? Number(params.category) : undefined;
  const area = typeof params.area === "string" ? params.area.trim() : "";
  const priceMin =
    typeof params.priceMin === "string" ? params.priceMin.trim() : "";
  const priceMax =
    typeof params.priceMax === "string" ? params.priceMax.trim() : "";

  const conditions: SQL[] = [eq(listings.status, "published")];
  if (categoryId) conditions.push(eq(listings.categoryId, categoryId));
  if (area) conditions.push(ilike(listings.locationArea, `%${area}%`));
  if (priceMin) conditions.push(gte(listings.pricePerDay, priceMin));
  if (priceMax) conditions.push(lte(listings.pricePerDay, priceMax));

  const db = getDb();
  const allCategories = await db
    .select({
      id: categories.id,
      nameHe: categories.nameHe,
      nameEn: categories.nameEn,
      schemaDefinition: categories.schemaDefinition,
    })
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
  const tCommon = await getTranslations("common");
  const locale = await getLocale();
  const categoryName = (c: { nameHe: string; nameEn: string }) =>
    locale === "en" ? c.nameEn : c.nameHe;

  // Current values as the forms/links should echo them (raw strings, so the
  // URL round-trips exactly as the user typed it).
  const str = (name: ParamName) =>
    typeof params[name] === "string" ? (params[name] as string) : "";
  const values: FilterValues = {
    category: str("category"),
    area: str("area"),
    priceMin: str("priceMin"),
    priceMax: str("priceMax"),
    startDate: str("startDate"),
    endDate: str("endDate"),
  };

  // Removable chips for everything except category (the chip row shows that).
  const active: { key: string; label: string; href: string }[] = [];
  if (area)
    active.push({
      key: "area",
      label: area,
      href: browseHref(values, { area: "" }),
    });
  if (priceMin || priceMax) {
    active.push({
      key: "price",
      label:
        priceMin && priceMax
          ? t("priceRange", {
              min: formatPrice(priceMin),
              max: formatPrice(priceMax),
            })
          : priceMin
            ? t("priceFrom", { min: formatPrice(priceMin) })
            : t("priceUpTo", { max: formatPrice(priceMax) }),
      href: browseHref(values, { priceMin: "", priceMax: "" }),
    });
  }
  const { startDate, endDate } = values;
  if (startDate || endDate) {
    active.push({
      key: "dates",
      label:
        startDate && endDate
          ? formatDateRange(startDate, endDate, locale)
          : startDate
            ? t("dateFrom", { date: formatDate(startDate, locale) })
            : t("dateUntil", { date: formatDate(endDate, locale) }),
      href: browseHref(values, { startDate: "", endDate: "" }),
    });
  }
  const anyFilter = active.length > 0 || Boolean(values.category);

  return (
    <main className="flex flex-1 flex-col pb-16">
      <Container size="wide" className="flex flex-col gap-6 pt-6 sm:pt-8">
        <div className="flex items-center gap-3 sm:gap-4">
          <CategoryTabs
            label={t("categoriesLabel")}
            className="flex-1"
            items={[
              {
                href: browseHref(values, { category: "" }),
                label: t("allChip"),
                icon: LayoutGrid,
                active: !values.category,
              },
              ...allCategories.map((c) => ({
                href: browseHref(values, { category: String(c.id) }),
                label: categoryName(c),
                icon: resolveIcon((c.schemaDefinition as CategorySchemaDefinition).icon),
                active: values.category === String(c.id),
              })),
            ]}
          />
          <span
            aria-hidden
            className="hidden h-8 w-px shrink-0 bg-border sm:block"
          />
          <ListingFilters
            values={values}
            activeCount={active.length}
            clearHref={browseHref(values, {
              area: "",
              priceMin: "",
              priceMax: "",
              startDate: "",
              endDate: "",
            })}
          />
        </div>

        <div className="flex flex-col gap-3">
          <h1 className="text-lg font-semibold text-foreground sm:text-xl">
            {t("resultCount", { count: results.length })}
          </h1>
          {active.length > 0 && (
            <ul
              aria-label={t("activeFiltersLabel")}
              className="flex flex-wrap gap-2"
            >
              {active.map((f) => (
                <li key={f.key}>
                  <Link
                    href={f.href}
                    aria-label={t("removeFilter", { label: f.label })}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full bg-surface-muted pe-2.5 ps-3.5 text-sm text-foreground transition-colors duration-150 hover:bg-border-subtle"
                  >
                    <span className="tabular-nums">{f.label}</span>
                    <X size={14} strokeWidth={2} aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {(startDate || endDate) && (
            <p className="text-sm text-muted-foreground">
              {t("availabilityNote")}
            </p>
          )}
        </div>

        {results.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title={t("empty")}
            description={anyFilter ? t("emptyHint") : undefined}
            actionHref={anyFilter ? "/listings" : undefined}
            actionLabel={anyFilter ? t("clearAll") : undefined}
            className="py-16"
          />
        ) : (
          <ul className={LISTING_GRID}>
            {results.map((listing) => (
              <li key={listing.id}>
                {/* title is user-generated content — rendered exactly as authored, never translated */}
                <ListingCard
                  href={`/listings/${listing.id}`}
                  title={listing.title}
                  imageUrl={listing.photos[0] ?? null}
                  subtitle={listing.locationArea}
                  price={formatShekels(listing.pricePerDay)}
                  perDayLabel={tCommon("perDay")}
                  badge={
                    locale === "en"
                      ? listing.categoryNameEn
                      : listing.categoryNameHe
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </Container>
    </main>
  );
}

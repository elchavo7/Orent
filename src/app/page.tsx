import { desc, eq } from "drizzle-orm";
import { PackageOpen } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { buttonClassName } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { ListingCard } from "@/components/ui/listing-card";
import { getDb } from "@/lib/db";
import { formatShekels } from "@/lib/format";
import { categories, listings } from "@/lib/schema";
import { CategoryChips } from "./_components/category-chips";

const RECENT_LIMIT = 8;

// Entry point into the product, not a marketing page: categories to jump
// into browse, the newest real listings, and one quiet prompt to list.
// Public read — published listings only, named columns only, never
// listings.locationExact (same privacy rule as the browse page).
export default async function Home() {
  const db = getDb();
  const allCategories = await db
    .select({
      id: categories.id,
      nameHe: categories.nameHe,
      nameEn: categories.nameEn,
    })
    .from(categories);

  const recent = await db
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
    .where(eq(listings.status, "published"))
    .orderBy(desc(listings.createdAt))
    .limit(RECENT_LIMIT);

  const t = await getTranslations("home");
  const tCommon = await getTranslations("common");
  const locale = await getLocale();
  const name = (he: string, en: string) => (locale === "en" ? en : he);

  return (
    <main className="flex flex-1 flex-col pb-16">
      <Container className="flex flex-col gap-10 pt-10 sm:pt-12">
        <div className="flex flex-col gap-6">
          <div className="flex max-w-2xl flex-col gap-2">
            <h1 className="text-[1.75rem] font-semibold tracking-tight text-foreground sm:text-[2rem]">
              {t("heroTitle")}
            </h1>
            <p className="text-base text-muted-foreground">{t("tagline")}</p>
          </div>
          {allCategories.length > 0 && (
            <CategoryChips
              label={t("categoriesLabel")}
              items={allCategories.map((c) => ({
                href: `/listings?category=${c.id}`,
                label: name(c.nameHe, c.nameEn),
              }))}
            />
          )}
        </div>

        <section
          aria-labelledby="recent-heading"
          className="flex flex-col gap-6"
        >
          <div className="flex items-baseline justify-between gap-4">
            <h2
              id="recent-heading"
              className="text-xl font-semibold text-foreground sm:text-[1.375rem]"
            >
              {t("recentTitle")}
            </h2>
            {recent.length > 0 && (
              <Link
                href="/listings"
                className="shrink-0 text-sm font-medium text-foreground underline underline-offset-4 transition-colors hover:text-accent"
              >
                {t("showAll")}
              </Link>
            )}
          </div>
          {recent.length === 0 ? (
            <EmptyState
              icon={PackageOpen}
              title={t("emptyTitle")}
              description={t("emptyBody")}
              actionHref="/listings/new"
              actionLabel={t("listYourItem")}
            />
          ) : (
            <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {recent.map((l) => (
                <li key={l.id}>
                  {/* title is user-generated content — rendered exactly as authored, never translated */}
                  <ListingCard
                    href={`/listings/${l.id}`}
                    title={l.title}
                    imageUrl={l.photos[0] ?? null}
                    subtitle={l.locationArea}
                    price={formatShekels(l.pricePerDay)}
                    perDayLabel={tCommon("perDay")}
                    badge={name(l.categoryNameHe, l.categoryNameEn)}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>

        {recent.length > 0 && (
          <section
            aria-labelledby="list-cta-heading"
            className="flex flex-col gap-4 rounded-2xl bg-surface-muted p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8"
          >
            <div className="flex max-w-xl flex-col gap-1">
              <h2
                id="list-cta-heading"
                className="text-lg font-semibold text-foreground"
              >
                {t("listCtaTitle")}
              </h2>
              <p className="text-sm text-muted-foreground">
                {t("listCtaBody")}
              </p>
            </div>
            <Link
              href="/listings/new"
              className={buttonClassName(
                "secondary",
                "self-start sm:self-auto",
                "lg",
              )}
            >
              {t("listYourItem")}
            </Link>
          </section>
        )}
      </Container>
    </main>
  );
}

import { count, desc, eq } from "drizzle-orm";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { Suspense } from "react";
import { Container } from "@/components/ui/container";
import { Logo } from "@/components/ui/logo";
import { isAdminEmail } from "@/lib/auth/guards";
import type { CategorySchemaDefinition } from "@/lib/categories";
import { getDb } from "@/lib/db";
import { categories, listings } from "@/lib/schema";
import { createClient } from "@/lib/supabase/server";
import { LocaleSwitcher } from "../locale-switcher";
import { SearchPill } from "./search-pill";
import { UserMenu } from "./user-menu";

// Global sticky header: wordmark · search (discovery pages only) · list
// your item, language, account menu. Auth-aware: the layout is already
// dynamic (cookie locale), so reading the session here costs no caching.
export async function SiteHeader() {
  const t = await getTranslations("nav");
  const locale = await getLocale();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const db = getDb();
  const published = eq(listings.status, "published");

  // Search panel data — public columns only (never location_exact):
  // categories with their data-driven icon and how many published items
  // each has, and the areas that actually have published items.
  const [allCategories, categoryCounts, areaCounts] = await Promise.all([
    db
      .select({
        id: categories.id,
        nameHe: categories.nameHe,
        nameEn: categories.nameEn,
        schemaDefinition: categories.schemaDefinition,
      })
      .from(categories),
    db
      .select({ categoryId: listings.categoryId, count: count() })
      .from(listings)
      .where(published)
      .groupBy(listings.categoryId),
    db
      .select({ area: listings.locationArea, count: count() })
      .from(listings)
      .where(published)
      .groupBy(listings.locationArea)
      .orderBy(desc(count()))
      .limit(50),
  ]);
  const countByCategory = new Map(categoryCounts.map((r) => [r.categoryId, r.count]));
  const searchCategories = allCategories.map((c) => ({
    id: c.id,
    name: locale === "en" ? c.nameEn : c.nameHe,
    icon: (c.schemaDefinition as CategorySchemaDefinition).icon ?? null,
    count: countByCategory.get(c.id) ?? 0,
  }));
  const searchAreas = areaCounts.map((r) => ({ name: r.area, count: r.count }));

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background">
      <Container size="wide" className="flex h-[4.5rem] items-center gap-3 sm:gap-4 lg:h-20">
        <div className="flex shrink-0 lg:flex-1">
          <Link
            href="/"
            aria-label={t("home")}
            className="group rounded-lg transition-opacity hover:opacity-85"
          >
            {/* Mark only on phones (header space is tight), mark + wordmark from sm. */}
            <Logo wordmarkClassName="hidden sm:inline" />
          </Link>
        </div>

        <div className="flex min-w-0 flex-1 justify-center lg:flex-none">
          <Suspense>
            <SearchPill categories={searchCategories} areas={searchAreas} />
          </Suspense>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-1 lg:flex-1">
          <Link
            href="/listings/new"
            className="hidden h-10 items-center whitespace-nowrap rounded-full px-4 text-sm font-medium text-foreground transition-colors duration-200 hover:bg-surface-muted lg:inline-flex"
          >
            {t("listYourItem")}
          </Link>
          <div className="hidden sm:block">
            <LocaleSwitcher locale={locale === "en" ? "en" : "he"} />
          </div>
          <div className="ms-1">
            <UserMenu
              email={user?.email ?? null}
              isAdmin={isAdminEmail(user?.email)}
            />
          </div>
        </div>
      </Container>
    </header>
  );
}

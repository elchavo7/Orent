import { eq } from "drizzle-orm";
import { ListChecks } from "lucide-react";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { getDb } from "@/lib/db";
import { formatShekels } from "@/lib/format";
import { listings } from "@/lib/schema";
import { ApproveButton } from "./approve-button";

// Admin gate lives in src/app/admin/layout.tsx. The review queue only has
// rows when settings.listing_moderation_enabled is on (toggled from
// /admin/settings), but the page works regardless.
export default async function AdminListingsPage() {
  const t = await getTranslations("admin.listings");
  const db = getDb();
  const draftListings = await db
    .select({
      id: listings.id,
      title: listings.title,
      locationArea: listings.locationArea,
      pricePerDay: listings.pricePerDay,
      createdAt: listings.createdAt,
    })
    .from(listings)
    .where(eq(listings.status, "draft"));

  const settingsLink = (chunks: React.ReactNode) => (
    <Link href="/admin/settings" className="text-foreground underline underline-offset-4 hover:text-accent">
      {chunks}
    </Link>
  );

  return (
    <Container className="flex flex-col gap-8 py-8 sm:py-10">
      <PageHeader title={t("title")} description={t.rich("description", { link: settingsLink })} />

      <section className="flex max-w-3xl flex-col gap-4">
        <h2 className="text-xl font-semibold text-foreground">
          {t("queueTitle")}{" "}
          <span className="font-normal text-muted-foreground tabular-nums">({draftListings.length})</span>
        </h2>
        {draftListings.length === 0 ? (
          <EmptyState icon={ListChecks} title={t("emptyTitle")} description={t("emptyBody")} />
        ) : (
          <ul className="flex flex-col divide-y divide-border rounded-2xl border border-border">
            {draftListings.map((l) => (
              <li
                key={l.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/listings/${l.id}`}
                      className="font-semibold text-foreground hover:underline"
                    >
                      {l.title}
                    </Link>
                    <Badge tone="warning">{t("pendingBadge")}</Badge>
                  </div>
                  <span className="text-sm text-muted-foreground">
                    {l.locationArea} ·{" "}
                    <span className="tabular-nums">
                      {t("pricePerDay", { price: formatShekels(l.pricePerDay) })}
                    </span>
                  </span>
                </div>
                <ApproveButton listingId={l.id} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </Container>
  );
}

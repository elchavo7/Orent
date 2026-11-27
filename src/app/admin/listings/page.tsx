import { eq } from "drizzle-orm";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { getDb } from "@/lib/db";
import { listings } from "@/lib/schema";
import { ApproveButton } from "./approve-button";

// Admin gate lives in src/app/admin/layout.tsx. The review queue only has
// rows when settings.listing_moderation_enabled is on (toggled from
// /admin/settings), but the page works regardless.
export default async function AdminListingsPage() {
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

  return (
    <main className="flex flex-1 flex-col gap-6 p-6 md:p-10">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">ניהול מודעות</h1>
          <p className="text-sm text-muted-foreground">
            הפעלה/כיבוי של אישור מודעות ב־
            <Link href="/admin/settings" className="text-accent hover:underline">
              הגדרות
            </Link>
          </p>
        </div>

        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium text-muted-foreground">
            מודעות בהמתנה לאישור {draftListings.length > 0 && `(${draftListings.length})`}
          </h2>
          {draftListings.length === 0 ? (
            <p className="rounded-md border border-border bg-surface p-4 text-sm text-muted-foreground">
              אין מודעות בהמתנה.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {draftListings.map((l) => (
                <li
                  key={l.id}
                  className="flex flex-col gap-3 rounded-md border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground">{l.title}</span>
                      <Badge tone="warning">ממתינה לאישור</Badge>
                    </div>
                    <span className="text-sm tabular-nums text-muted-foreground">
                      {l.locationArea} · ₪{l.pricePerDay}/יום
                    </span>
                  </div>
                  <ApproveButton listingId={l.id} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}

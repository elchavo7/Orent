import { eq } from "drizzle-orm";
import Link from "next/link";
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
    <main className="flex flex-1 flex-col items-center gap-6 p-16">
      <h1 className="text-2xl font-semibold">ניהול מודעות</h1>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        הפעלה/כיבוי של אישור מודעות: <Link href="/admin/settings" className="underline">הגדרות</Link>
      </p>

      <h2 className="text-lg font-medium">מודעות בהמתנה לאישור</h2>
      {draftListings.length === 0 && <p>אין מודעות בהמתנה.</p>}
      <ul className="flex w-full max-w-md flex-col gap-4">
        {draftListings.map((l) => (
          <li
            key={l.id}
            className="flex flex-col gap-2 rounded border border-zinc-300 p-4 dark:border-zinc-700"
          >
            <span className="font-medium">{l.title}</span>
            <span className="text-sm text-zinc-600 dark:text-zinc-400">
              {l.locationArea} · ₪{l.pricePerDay}/יום
            </span>
            <ApproveButton listingId={l.id} />
          </li>
        ))}
      </ul>
    </main>
  );
}

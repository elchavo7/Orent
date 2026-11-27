import { config } from "dotenv";

config({ path: ".env.local" });

import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";

// One-off setup for the public `listing-photos` bucket (Phase 3): creates
// the bucket row and RLS policies on storage.objects directly via SQL, same
// approach as src/scripts/setup-storage.ts used for the private `id-photos`
// bucket. This bucket is public (unlike id-photos) since listing photos are
// meant to be publicly visible. Idempotent, safe to re-run.
//
// Run: tsx src/scripts/setup-listing-photos-storage.ts
async function main() {
  const db = getDb();

  await db.execute(sql`
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('listing-photos', 'listing-photos', true, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
    on conflict (id) do nothing
  `);

  // Owner can upload only under their own uid prefix
  // ("<uid>/<filename>" — see listing-form.tsx).
  await db.execute(
    sql`drop policy if exists "listing_photos_owner_insert" on storage.objects`,
  );
  await db.execute(sql`
    create policy "listing_photos_owner_insert" on storage.objects
    for insert to authenticated
    with check (
      bucket_id = 'listing-photos'
      and (storage.foldername(name))[1] = auth.uid()::text
    )
  `);

  // Anyone (including anonymous) can read — listing photos are public.
  await db.execute(
    sql`drop policy if exists "listing_photos_public_select" on storage.objects`,
  );
  await db.execute(sql`
    create policy "listing_photos_public_select" on storage.objects
    for select to public
    using (bucket_id = 'listing-photos')
  `);

  console.log("listing-photos bucket + policies ready");
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

import { config } from "dotenv";

config({ path: ".env.local" });

import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";

// One-off setup for the private `booking-photos` bucket (Phase 7): pickup
// confirmation, return confirmation, and damage-claim photos. Same approach
// as src/scripts/setup-storage.ts for `id-photos` — owner-uid-prefix
// insert/select + an admin read policy for the dispute-resolution queue.
// Idempotent, safe to re-run; re-run whenever ADMIN_EMAILS changes.
//
// Run: tsx src/scripts/setup-booking-photos-storage.ts
async function main() {
  const adminEmails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  if (adminEmails.length === 0) {
    throw new Error("ADMIN_EMAILS is empty — set it before running this script");
  }

  const db = getDb();

  await db.execute(sql`
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('booking-photos', 'booking-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
    on conflict (id) do nothing
  `);

  await db.execute(
    sql`drop policy if exists "booking_photos_owner_insert" on storage.objects`,
  );
  await db.execute(sql`
    create policy "booking_photos_owner_insert" on storage.objects
    for insert to authenticated
    with check (
      bucket_id = 'booking-photos'
      and (storage.foldername(name))[1] = auth.uid()::text
    )
  `);

  await db.execute(
    sql`drop policy if exists "booking_photos_owner_select" on storage.objects`,
  );
  await db.execute(sql`
    create policy "booking_photos_owner_select" on storage.objects
    for select to authenticated
    using (
      bucket_id = 'booking-photos'
      and (storage.foldername(name))[1] = auth.uid()::text
    )
  `);

  const adminEmailsSqlArray = adminEmails
    .map((email) => `'${email.replace(/'/g, "''")}'`)
    .join(", ");

  await db.execute(
    sql`drop policy if exists "booking_photos_admin_select" on storage.objects`,
  );
  await db.execute(
    sql.raw(`
      create policy "booking_photos_admin_select" on storage.objects
      for select to authenticated
      using (
        bucket_id = 'booking-photos'
        and lower(coalesce(auth.jwt() ->> 'email', '')) in (${adminEmailsSqlArray})
      )
    `),
  );

  console.log("booking-photos bucket + policies ready for admin(s):", adminEmails);
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

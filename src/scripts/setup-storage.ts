import { config } from "dotenv";

config({ path: ".env.local" });

import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";

// One-off setup for the private `id-photos` bucket: creates the bucket row
// and RLS policies on storage.objects directly via SQL (no service-role key
// available yet — see CLAUDE.md). Idempotent, safe to re-run.
//
// Run: tsx src/scripts/setup-storage.ts
//
// Re-run this script whenever ADMIN_EMAILS changes — the admin read policy
// bakes the current list in as literal values (Postgres RLS policies can't
// reference a Node env var at evaluation time, and CLAUDE.md rules out a
// DB role/permissions table for this).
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
    values ('id-photos', 'id-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
    on conflict (id) do nothing
  `);

  // Supabase enables RLS on storage.objects by default; the connection role
  // isn't its owner so we can't (and don't need to) ALTER TABLE here.

  // Owner can upload/read only objects under their own uid prefix
  // ("<uid>/<filename>" — see id-photo-upload-form.tsx).
  await db.execute(
    sql`drop policy if exists "id_photos_owner_insert" on storage.objects`,
  );
  await db.execute(sql`
    create policy "id_photos_owner_insert" on storage.objects
    for insert to authenticated
    with check (
      bucket_id = 'id-photos'
      and (storage.foldername(name))[1] = auth.uid()::text
    )
  `);

  await db.execute(
    sql`drop policy if exists "id_photos_owner_select" on storage.objects`,
  );
  await db.execute(sql`
    create policy "id_photos_owner_select" on storage.objects
    for select to authenticated
    using (
      bucket_id = 'id-photos'
      and (storage.foldername(name))[1] = auth.uid()::text
    )
  `);

  // Admin read: any configured admin email can SELECT any object in the
  // bucket, so the review page can sign URLs for other users' photos.
  const adminEmailsSqlArray = adminEmails
    .map((email) => `'${email.replace(/'/g, "''")}'`)
    .join(", ");

  await db.execute(
    sql`drop policy if exists "id_photos_admin_select" on storage.objects`,
  );
  await db.execute(
    sql.raw(`
      create policy "id_photos_admin_select" on storage.objects
      for select to authenticated
      using (
        bucket_id = 'id-photos'
        and lower(coalesce(auth.jwt() ->> 'email', '')) in (${adminEmailsSqlArray})
      )
    `),
  );

  console.log("Storage bucket + policies ready for admin(s):", adminEmails);
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

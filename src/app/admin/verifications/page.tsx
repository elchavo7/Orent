import { and, eq, isNotNull } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { users } from "@/lib/schema";
import { createClient } from "@/lib/supabase/server";
import { ApproveButton } from "./approve-button";

// Admin gate lives in src/app/admin/layout.tsx. Storage read access for
// OTHER users' photos is granted by a second RLS policy on storage.objects
// (see src/scripts/setup-storage.ts) — this page's signed-url calls rely on
// that policy, not on elevated keys.
export default async function AdminVerificationsPage() {
  const supabase = await createClient();
  const db = getDb();
  const pending = await db
    .select({
      id: users.id,
      phone: users.phone,
      idPhotoUrl: users.idPhotoUrl,
    })
    .from(users)
    .where(and(isNotNull(users.idPhotoUrl), eq(users.idVerified, false)));

  const withUrls = await Promise.all(
    pending.map(async (row) => {
      const { data } = await supabase.storage
        .from("id-photos")
        .createSignedUrl(row.idPhotoUrl!, 300);
      return { ...row, signedUrl: data?.signedUrl ?? null };
    }),
  );

  return (
    <main className="flex flex-1 flex-col items-center gap-6 p-16">
      <h1 className="text-2xl font-semibold">בקשות אימות תעודת זהות</h1>
      {withUrls.length === 0 && <p>אין בקשות בהמתנה.</p>}
      <ul className="flex w-full max-w-md flex-col gap-4">
        {withUrls.map((u) => (
          <li
            key={u.id}
            className="flex flex-col items-center gap-3 rounded border border-zinc-300 p-4 dark:border-zinc-700"
          >
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {u.phone ?? "—"}
            </p>
            {u.signedUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- signed URL, not an optimizable static asset
              <img
                src={u.signedUrl}
                alt="תעודת זהות"
                className="max-w-xs rounded border"
              />
            )}
            <ApproveButton userId={u.id} />
          </li>
        ))}
      </ul>
    </main>
  );
}

import { and, eq, isNotNull } from "drizzle-orm";
import { Badge } from "@/components/ui/badge";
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
    <main className="flex flex-1 flex-col gap-6 p-6 md:p-10">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        <h1 className="text-2xl font-semibold">בקשות אימות תעודת זהות</h1>

        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium text-muted-foreground">
            ממתינות לאימות {withUrls.length > 0 && `(${withUrls.length})`}
          </h2>
          {withUrls.length === 0 ? (
            <p className="rounded-md border border-border bg-surface p-4 text-sm text-muted-foreground">
              אין בקשות בהמתנה.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {withUrls.map((u) => (
                <li
                  key={u.id}
                  className="flex flex-col gap-3 rounded-md border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
                    {u.signedUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element -- signed URL, not an optimizable static asset
                      <img
                        src={u.signedUrl}
                        alt="תעודת זהות"
                        width={160}
                        height={96}
                        className="h-24 w-40 rounded-md border border-border bg-surface-muted object-cover"
                      />
                    ) : (
                      <div className="h-24 w-40 rounded-md border border-border bg-surface-muted" />
                    )}
                    <div className="flex items-center gap-2">
                      <span className="font-medium tabular-nums text-foreground">
                        {u.phone ?? "—"}
                      </span>
                      <Badge tone="warning">ממתין לאימות</Badge>
                    </div>
                  </div>
                  <ApproveButton userId={u.id} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}

import { and, eq, isNotNull } from "drizzle-orm";
import { IdCard, ImageOff } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { getDb } from "@/lib/db";
import { users } from "@/lib/schema";
import { createClient } from "@/lib/supabase/server";
import { ApproveButton } from "./approve-button";

// Admin gate lives in src/app/admin/layout.tsx. Storage read access for
// OTHER users' photos is granted by a second RLS policy on storage.objects
// (see src/scripts/setup-storage.ts) — this page's signed-url calls rely on
// that policy, not on elevated keys.
export default async function AdminVerificationsPage() {
  const t = await getTranslations("admin.verifications");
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
    <Container className="flex flex-col gap-8 py-8 sm:py-10">
      <PageHeader title={t("title")} description={t("description")} />

      <section className="flex max-w-3xl flex-col gap-4">
        <h2 className="text-xl font-semibold text-foreground">
          {t("queueTitle")}{" "}
          <span className="font-normal text-muted-foreground tabular-nums">({withUrls.length})</span>
        </h2>
        {withUrls.length === 0 ? (
          <EmptyState icon={IdCard} title={t("emptyTitle")} description={t("emptyBody")} />
        ) : (
          <ul className="flex flex-col divide-y divide-border rounded-2xl border border-border">
            {withUrls.map((u) => (
              <li
                key={u.id}
                className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
                  {u.signedUrl ? (
                    <a
                      href={u.signedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t("openPhoto")}
                      className="block w-fit overflow-hidden rounded-xl border border-border transition-shadow hover:shadow-card"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- signed URL, not an optimizable static asset */}
                      <img
                        src={u.signedUrl}
                        alt={t("idPhotoAlt")}
                        width={192}
                        height={120}
                        className="h-30 w-48 bg-surface-muted object-cover"
                      />
                    </a>
                  ) : (
                    <div className="flex h-30 w-48 flex-col items-center justify-center gap-1 rounded-xl border border-border bg-surface-muted text-xs text-muted-foreground">
                      <ImageOff size={20} strokeWidth={1.5} aria-hidden />
                      {t("noPhoto")}
                    </div>
                  )}
                  <div className="flex flex-col items-start gap-1.5">
                    <span className="text-sm text-muted-foreground">{t("phoneLabel")}</span>
                    <span dir="ltr" className="font-semibold tabular-nums text-foreground">
                      {u.phone ?? "—"}
                    </span>
                    <Badge tone="warning">{t("pendingBadge")}</Badge>
                  </div>
                </div>
                <ApproveButton userId={u.id} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </Container>
  );
}

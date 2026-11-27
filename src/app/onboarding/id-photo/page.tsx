import { eq } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { getDb } from "@/lib/db";
import { users } from "@/lib/schema";
import { createClient } from "@/lib/supabase/server";
import { IdPhotoUploadForm } from "./id-photo-upload-form";

export default async function IdPhotoPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const db = getDb();
  const [row] = await db
    .select({ idPhotoUrl: users.idPhotoUrl, idVerified: users.idVerified })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);

  let previewUrl: string | null = null;
  if (row?.idPhotoUrl) {
    const { data } = await supabase.storage
      .from("id-photos")
      .createSignedUrl(row.idPhotoUrl, 60);
    previewUrl = data?.signedUrl ?? null;
  }

  const t = await getTranslations("onboardingIdPhoto");

  return (
    <main className="flex flex-1 flex-col items-center justify-center p-6 sm:p-16">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <h1 className="text-2xl font-semibold text-foreground">{t("title")}</h1>
        {row?.idPhotoUrl ? (
          <div className="flex flex-col items-center gap-4 rounded-lg border border-border bg-surface p-6 shadow-sm">
            {previewUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- signed URL, not an optimizable static asset
              <img
                src={previewUrl}
                alt={t("alt")}
                className="max-w-xs rounded-md border border-border"
              />
            )}
            <Badge tone={row.idVerified ? "success" : "warning"}>
              {row.idVerified ? t("verified") : t("pendingReview")}
            </Badge>
          </div>
        ) : (
          <div className="rounded-lg border border-border bg-surface p-6 shadow-sm">
            <IdPhotoUploadForm />
          </div>
        )}
      </div>
    </main>
  );
}

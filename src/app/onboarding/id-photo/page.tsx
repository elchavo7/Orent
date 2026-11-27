import { eq } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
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
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-16">
      <h1 className="text-2xl font-semibold">{t("title")}</h1>
      {row?.idPhotoUrl ? (
        <div className="flex flex-col items-center gap-3">
          {previewUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- signed URL, not an optimizable static asset
            <img src={previewUrl} alt={t("alt")} className="max-w-xs rounded border" />
          )}
          <p>{row.idVerified ? t("verified") : t("pendingReview")}</p>
        </div>
      ) : (
        <IdPhotoUploadForm />
      )}
    </main>
  );
}

import { eq } from "drizzle-orm";
import { Lock } from "lucide-react";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell, StepIndicator } from "@/app/(auth)/auth-shell";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { getDb } from "@/lib/db";
import { users } from "@/lib/schema";
import { createClient } from "@/lib/supabase/server";
import { IdPhotoUploadForm } from "./id-photo-upload-form";

export default async function IdPhotoPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in?next=%2Fonboarding%2Fid-photo");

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

  const privacyNote = (
    <p className="flex items-start gap-2 text-sm text-muted-foreground">
      <Lock className="mt-0.5 size-4 shrink-0" strokeWidth={1.5} aria-hidden />
      {t("privacyNote")}
    </p>
  );

  return (
    <AuthShell
      eyebrow={<StepIndicator current={2} total={2} label={t("step")} />}
      title={t("title")}
      subtitle={row?.idPhotoUrl ? undefined : t("subtitle")}
    >
      {row?.idPhotoUrl ? (
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-base font-medium text-foreground">{t("uploadedHeading")}</span>
              <Badge tone={row.idVerified ? "success" : "warning"}>
                {row.idVerified ? t("verified") : t("pendingReview")}
              </Badge>
            </div>
            {previewUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- signed URL, not an optimizable static asset
              <img
                src={previewUrl}
                alt={t("alt")}
                className="max-h-72 w-full rounded-xl border border-border bg-surface-muted object-contain"
              />
            )}
            <p className="text-sm text-muted-foreground">
              {row.idVerified ? t("verifiedNote") : t("reviewNote")}
            </p>
          </div>
          {/* Replacing is only offered while the photo is still awaiting
              review — saveIdPhotoPath already overwrites the stored path;
              a verified ID is never swapped out from under the admin. */}
          {!row.idVerified && <IdPhotoUploadForm replace />}
          {privacyNote}
          <Link href="/account" className={buttonClassName("secondary", "w-full", "lg")}>
            {t("backToAccount")}
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          <IdPhotoUploadForm />
          {privacyNote}
        </div>
      )}
    </AuthShell>
  );
}

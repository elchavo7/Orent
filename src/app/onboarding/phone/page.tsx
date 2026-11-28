import { eq } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell, StepIndicator } from "@/app/(auth)/auth-shell";
import { safeNext, withNext } from "@/app/(auth)/safe-next";
import { Alert } from "@/components/ui/alert";
import { buttonClassName } from "@/components/ui/button";
import { getDb } from "@/lib/db";
import { users } from "@/lib/schema";
import { createClient } from "@/lib/supabase/server";
import { PhoneVerifyForm } from "./phone-verify-form";

export default async function PhoneVerificationPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const next = safeNext((await searchParams).next);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(withNext("/sign-in", withNext("/onboarding/phone", next)));

  const db = getDb();
  const [row] = await db
    .select({ phone: users.phone, phoneVerified: users.phoneVerified, idPhotoUrl: users.idPhotoUrl })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);

  const t = await getTranslations("onboardingPhone");

  return (
    <AuthShell
      eyebrow={<StepIndicator current={1} total={2} label={t("step")} />}
      title={t("title")}
      subtitle={row?.phoneVerified ? undefined : t("subtitle")}
    >
      {row?.phoneVerified ? (
        <div className="flex flex-col gap-6">
          <Alert tone="success" title={t("verifiedTitle")}>
            <span dir="ltr" className="tabular-nums">
              {row.phone}
            </span>
          </Alert>
          <div className="flex flex-col gap-3">
            {next ? (
              <Link href={next} className={buttonClassName("primary", "w-full", "lg")}>
                {t("continue")}
              </Link>
            ) : (
              !row.idPhotoUrl && (
                <Link href="/onboarding/id-photo" className={buttonClassName("primary", "w-full", "lg")}>
                  {t("nextIdPhoto")}
                </Link>
              )
            )}
            <Link
              href="/account"
              className={buttonClassName(next || !row.idPhotoUrl ? "secondary" : "primary", "w-full", "lg")}
            >
              {t("backToAccount")}
            </Link>
          </div>
        </div>
      ) : (
        <PhoneVerifyForm next={next} />
      )}
    </AuthShell>
  );
}

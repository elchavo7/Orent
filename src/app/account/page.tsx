import { eq } from "drizzle-orm";
import { ChevronRight, IdCard, Phone } from "lucide-react";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { ensureUserRow } from "@/lib/auth/ensure-user";
import { getDb } from "@/lib/db";
import { users } from "@/lib/schema";
import { createClient } from "@/lib/supabase/server";
import { SignOutButton } from "./sign-out-button";

// Post-sign-in landing hub — also the simplest place to guarantee the
// public.users row exists (idempotent), covering any sign-in path that
// didn't already call ensureUserRow (e.g. a session restored by middleware
// alone).
export default async function AccountPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  await ensureUserRow();
  const t = await getTranslations("account");

  const db = getDb();
  const [row] = await db
    .select({
      phoneVerified: users.phoneVerified,
      idPhotoUrl: users.idPhotoUrl,
      idVerified: users.idVerified,
    })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);

  const idPhotoTone: BadgeTone = row?.idPhotoUrl ? (row.idVerified ? "success" : "warning") : "neutral";
  const idPhotoStatus = row?.idPhotoUrl
    ? row.idVerified
      ? t("statusVerified")
      : t("idStatusPending")
    : t("idStatusNotUploaded");

  return (
    <main className="flex flex-1 flex-col items-center justify-center p-6 sm:p-16">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold text-foreground">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">{user.email}</p>
        </div>

        <div className="flex flex-col gap-2">
          <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {t("verificationHeading")}
          </h2>
          <div className="flex flex-col divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface shadow-sm">
            <Link
              href="/onboarding/phone"
              className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-muted"
            >
              <Phone className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
              <span className="flex-1 text-sm font-medium text-foreground">
                {t("phoneLinkLabel")}
              </span>
              <Badge tone={row?.phoneVerified ? "success" : "warning"}>
                {row?.phoneVerified ? t("statusVerified") : t("statusNotVerified")}
              </Badge>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground rtl:rotate-180" strokeWidth={1.5} />
            </Link>
            <Link
              href="/onboarding/id-photo"
              className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-muted"
            >
              <IdCard className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
              <span className="flex-1 text-sm font-medium text-foreground">
                {t("idPhotoLinkLabel")}
              </span>
              <Badge tone={idPhotoTone}>{idPhotoStatus}</Badge>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground rtl:rotate-180" strokeWidth={1.5} />
            </Link>
          </div>
        </div>

        <SignOutButton />
      </div>
    </main>
  );
}

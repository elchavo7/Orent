import { eq } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { redirect } from "next/navigation";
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

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-16">
      <h1 className="text-2xl font-semibold">{t("title")}</h1>
      <p className="text-zinc-600 dark:text-zinc-400">{user.email}</p>
      <ul className="flex w-full max-w-sm flex-col gap-3">
        <li>
          <Link
            href="/onboarding/phone"
            className="block rounded border border-zinc-300 px-3 py-2 dark:border-zinc-700"
          >
            {t("phoneLink", {
              status: row?.phoneVerified ? t("statusVerified") : t("statusNotVerified"),
            })}
          </Link>
        </li>
        <li>
          <Link
            href="/onboarding/id-photo"
            className="block rounded border border-zinc-300 px-3 py-2 dark:border-zinc-700"
          >
            {t("idPhotoLink", {
              status: row?.idPhotoUrl
                ? row.idVerified
                  ? t("statusVerified")
                  : t("idStatusPending")
                : t("idStatusNotUploaded"),
            })}
          </Link>
        </li>
      </ul>
      <SignOutButton />
    </main>
  );
}

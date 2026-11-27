import { eq } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { users } from "@/lib/schema";
import { createClient } from "@/lib/supabase/server";
import { PhoneVerifyForm } from "./phone-verify-form";

export default async function PhoneVerificationPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const db = getDb();
  const [row] = await db
    .select({ phone: users.phone, phoneVerified: users.phoneVerified })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);

  const t = await getTranslations("onboardingPhone");

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-16">
      <h1 className="text-2xl font-semibold">{t("title")}</h1>
      {row?.phoneVerified ? (
        <p>{t("verifiedMessage", { phone: row.phone ?? "" })}</p>
      ) : (
        <PhoneVerifyForm />
      )}
    </main>
  );
}

import { eq } from "drizzle-orm";
import { ShieldCheck } from "lucide-react";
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
    <main className="flex flex-1 flex-col items-center justify-center p-6 sm:p-16">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <h1 className="text-2xl font-semibold text-foreground">{t("title")}</h1>
        {row?.phoneVerified ? (
          <div className="flex items-center gap-3 rounded-lg border border-border bg-surface p-6 shadow-sm">
            <ShieldCheck className="h-5 w-5 shrink-0 text-success" strokeWidth={1.5} />
            <p className="text-sm text-foreground">
              {t("verifiedMessage", { phone: row.phone ?? "" })}
            </p>
          </div>
        ) : (
          <div className="rounded-lg border border-border bg-surface p-6 shadow-sm">
            <PhoneVerifyForm />
          </div>
        )}
      </div>
    </main>
  );
}

"use server";

import { getTranslations } from "next-intl/server";
import { getDb } from "@/lib/db";
import { users } from "@/lib/schema";
import { createClient } from "@/lib/supabase/server";

// Called after the client confirms the phone_change OTP with Supabase.
// Trusts only `user.phone` off the server-side session — Supabase sets
// that field itself once verifyOtp succeeds, so this can't be spoofed by
// passing an arbitrary phone number from the client.
export async function confirmPhoneVerified() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !user.phone) {
    const t = await getTranslations("onboardingPhone.errors");
    return { ok: false as const, error: t("noVerifiedPhone") };
  }

  const db = getDb();
  await db
    .insert(users)
    .values({ id: user.id, phone: user.phone, phoneVerified: true })
    .onConflictDoUpdate({
      target: users.id,
      set: { phone: user.phone, phoneVerified: true },
    });

  return { ok: true as const };
}

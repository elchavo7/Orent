"use server";

import { eq } from "drizzle-orm";
import { isAdminEmail } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { settings } from "@/lib/schema";
import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };

type SettingsInput = {
  commissionRate: string;
  cancellationCutoffHours: number;
  claimWindowHours: number;
  listingModerationEnabled: boolean;
  paymentMode: "mock" | "live";
  phoneVerificationRequired: boolean;
};

export async function updateSettings(input: SettingsInput): Promise<Result> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !isAdminEmail(user.email)) {
    return { ok: false, error: "אין הרשאה" };
  }

  if (
    !Number.isFinite(Number(input.commissionRate)) ||
    !Number.isInteger(input.cancellationCutoffHours) ||
    !Number.isInteger(input.claimWindowHours) ||
    (input.paymentMode !== "mock" && input.paymentMode !== "live") ||
    typeof input.phoneVerificationRequired !== "boolean"
  ) {
    return { ok: false, error: "קלט לא תקין" };
  }

  const db = getDb();
  await db.update(settings).set(input).where(eq(settings.id, 1));
  return { ok: true };
}

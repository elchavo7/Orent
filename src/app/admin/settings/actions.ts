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
};

export async function updateSettings(input: SettingsInput): Promise<Result> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !isAdminEmail(user.email)) {
    return { ok: false, error: "Forbidden" };
  }

  if (
    !Number.isFinite(Number(input.commissionRate)) ||
    !Number.isInteger(input.cancellationCutoffHours) ||
    !Number.isInteger(input.claimWindowHours) ||
    (input.paymentMode !== "mock" && input.paymentMode !== "live")
  ) {
    return { ok: false, error: "Invalid input" };
  }

  const db = getDb();
  await db.update(settings).set(input).where(eq(settings.id, 1));
  return { ok: true };
}

"use server";

import { eq } from "drizzle-orm";
import { isAdminEmail } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { users } from "@/lib/schema";
import { createClient } from "@/lib/supabase/server";

export async function approveVerification(userId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !isAdminEmail(user.email)) {
    return { ok: false as const, error: "אין הרשאה" };
  }

  const db = getDb();
  await db.update(users).set({ idVerified: true }).where(eq(users.id, userId));
  return { ok: true as const };
}

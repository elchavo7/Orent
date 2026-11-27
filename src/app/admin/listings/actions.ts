"use server";

import { eq } from "drizzle-orm";
import { isAdminEmail } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { listings } from "@/lib/schema";
import { createClient } from "@/lib/supabase/server";

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !isAdminEmail(user.email)) return null;
  return user;
}

export async function approveListing(listingId: string) {
  if (!(await requireAdmin())) return { ok: false as const, error: "אין הרשאה" };

  const db = getDb();
  await db.update(listings).set({ status: "published" }).where(eq(listings.id, listingId));
  return { ok: true as const };
}

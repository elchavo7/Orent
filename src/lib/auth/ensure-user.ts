"use server";

import { getDb } from "@/lib/db";
import { users } from "@/lib/schema";
import { createClient } from "@/lib/supabase/server";

// Idempotent: creates the public.users row for the currently signed-in
// auth user if it doesn't exist yet. Reads the user id from the session
// cookie (server-side) rather than trusting a client-supplied id. Call
// right after sign-up/sign-in and from the OAuth callback route.
export async function ensureUserRow() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const db = getDb();
  await db.insert(users).values({ id: user.id }).onConflictDoNothing();
}

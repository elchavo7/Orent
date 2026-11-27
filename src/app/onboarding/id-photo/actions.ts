"use server";

import { getTranslations } from "next-intl/server";
import { getDb } from "@/lib/db";
import { users } from "@/lib/schema";
import { createClient } from "@/lib/supabase/server";

// Records the storage path after a successful client-side upload. Only
// accepts a path under the caller's own uid prefix — matches the storage
// RLS policy, so this can never record someone else's upload.
export async function saveIdPhotoPath(path: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const t = await getTranslations("onboardingIdPhoto.errors");
  if (!user) return { ok: false as const, error: t("notSignedIn") };

  if (!path.startsWith(`${user.id}/`)) {
    return { ok: false as const, error: t("invalidPath") };
  }

  const db = getDb();
  await db
    .insert(users)
    .values({ id: user.id, idPhotoUrl: path })
    .onConflictDoUpdate({ target: users.id, set: { idPhotoUrl: path } });

  return { ok: true as const };
}

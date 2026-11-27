"use server";

import { isAdminEmail } from "@/lib/auth/guards";
import { resolveDispute as resolveDisputeCore } from "@/lib/booking-lifecycle";
import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };

export async function resolveDispute(bookingId: string, captureAmountCents: number): Promise<Result> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !isAdminEmail(user.email)) {
    return { ok: false, error: "Forbidden" };
  }
  return resolveDisputeCore(bookingId, user.id, captureAmountCents);
}

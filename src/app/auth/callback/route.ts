import { NextResponse } from "next/server";
import { DEFAULT_NEXT, safeNext, withNext } from "@/app/(auth)/safe-next";
import { ensureUserRow } from "@/lib/auth/ensure-user";
import { createClient } from "@/lib/supabase/server";

// Hit after Google OAuth redirect and after an email-confirmation link
// click (both use Supabase's PKCE `?code=` param).
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const requestedNext = safeNext(searchParams.get("next"));
  const next = requestedNext ?? DEFAULT_NEXT;

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      await ensureUserRow();
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(
    `${origin}${withNext("/sign-in?error=auth_callback_failed", requestedNext)}`,
  );
}

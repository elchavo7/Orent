import { createClient } from "@supabase/supabase-js";

// Node <22 has no global WebSocket, which makes supabase-js's realtime
// client throw at construction time — even though this admin client only
// ever calls the (plain-HTTP) Auth Admin API and never opens a realtime
// channel. A no-op transport sidesteps that construction-time check; see
// @supabase/realtime-js's own suggested workaround for this exact error.
class NoopWebSocketTransport {}

// Service-role Supabase client — bypasses RLS, full Auth Admin API access.
// Server-only: never import this into client-facing/browser code. Used to
// resolve a user's email via auth.users, since public.users has no email
// column (see CLAUDE.md).
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: { autoRefreshToken: false, persistSession: false },
      realtime: { transport: NoopWebSocketTransport as unknown as typeof WebSocket },
    },
  );
}

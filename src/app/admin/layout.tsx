import { redirect } from "next/navigation";
import { Container } from "@/components/ui/container";
import { isAdminEmail } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { AdminNav } from "./admin-nav";

// Single admin-email gate for the whole /admin area (env-var allowlist, see
// src/lib/auth/guards.ts). Individual pages below no longer repeat this
// check — this layout runs for every /admin/* request. Server actions each
// still re-check admin independently (can't be gated by a layout, since
// they can be invoked directly), so a non-admin can't mutate data even if a
// page render were ever skipped.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !isAdminEmail(user.email)) {
    redirect("/");
  }

  return (
    <div className="flex flex-1 flex-col">
      <Container className="pt-4 sm:pt-6">
        <AdminNav />
      </Container>
      {children}
    </div>
  );
}

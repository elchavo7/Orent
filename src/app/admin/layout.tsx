import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdminEmail } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";

const NAV = [
  { href: "/admin/settings", label: "הגדרות" },
  { href: "/admin/listings", label: "ניהול מודעות" },
  { href: "/admin/verifications", label: "אימות זהות" },
  { href: "/admin/disputes", label: "תביעות ואיחורים" },
  { href: "/admin/metrics", label: "מדדים" },
];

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
      <nav className="flex gap-4 border-b border-zinc-300 p-4 text-sm font-medium dark:border-zinc-700">
        {NAV.map((item) => (
          <Link key={item.href} href={item.href}>
            {item.label}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
}

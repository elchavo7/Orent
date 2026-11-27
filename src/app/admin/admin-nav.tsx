"use client";

import { clsx } from "clsx";
import { AlertTriangle, BarChart3, IdCard, ListChecks, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/admin/settings", label: "הגדרות", icon: Settings },
  { href: "/admin/listings", label: "ניהול מודעות", icon: ListChecks },
  { href: "/admin/verifications", label: "אימות זהות", icon: IdCard },
  { href: "/admin/disputes", label: "תביעות ואיחורים", icon: AlertTriangle },
  { href: "/admin/metrics", label: "מדדים", icon: BarChart3 },
] as const;

// Client component so it can read the active segment via usePathname() —
// the server layout around it only needs to run the admin-email redirect
// check, not re-render on navigation.
export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav className="flex flex-wrap gap-1 p-3 text-sm font-medium">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname?.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={clsx(
              "flex items-center gap-2 rounded-md px-3 py-2 transition-colors",
              active
                ? "bg-surface-muted text-accent"
                : "text-muted-foreground hover:bg-surface-muted hover:text-foreground",
            )}
          >
            <Icon className="h-4 w-4" strokeWidth={1.5} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

"use client";

import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { Tabs } from "@/components/ui/tabs";

const NAV = [
  { href: "/admin/settings", key: "settings" },
  { href: "/admin/listings", key: "listings" },
  { href: "/admin/verifications", key: "verifications" },
  { href: "/admin/disputes", key: "disputes" },
  { href: "/admin/metrics", key: "metrics" },
] as const;

// Client component so it can read the active segment via usePathname() —
// the server layout around it only needs to run the admin-email redirect
// check, not re-render on navigation. Underline tabs; scrolls sideways on
// narrow screens.
export function AdminNav() {
  const t = useTranslations("admin.nav");
  const pathname = usePathname();

  return (
    <Tabs
      label={t("label")}
      items={NAV.map(({ href, key }) => ({
        href,
        label: t(key),
        active: pathname === href || (pathname?.startsWith(`${href}/`) ?? false),
      }))}
    />
  );
}

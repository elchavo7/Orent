"use client";

import {
  CalendarCheck,
  CircleUserRound,
  LogIn,
  LogOut,
  Menu as MenuIcon,
  PlusCircle,
  Settings2,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/ui/avatar";
import { GlyphAvatar } from "@/components/ui/glyph-avatar";
import { Menu, type MenuItem } from "@/components/ui/menu";
import { createClient } from "@/lib/supabase/client";

// Header account menu: pill trigger (menu glyph + avatar) → dropdown.
// Signed-out visitors get sign up / sign in; signed-in users get their
// destinations. Sign out mirrors src/app/account/sign-out-button.tsx:
// Supabase signOut, then /sign-in + refresh so server components re-read
// the (now empty) session.
export function UserMenu({
  email,
  isAdmin,
}: {
  /** Signed-in user's email, or null when signed out. */
  email: string | null;
  isAdmin: boolean;
}) {
  const t = useTranslations("nav");
  const router = useRouter();

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/sign-in");
    router.refresh();
  }

  // Icon + text, like Airbnb's account menu — the icon is decorative, the
  // text stays the accessible name.
  const withIcon = (Icon: LucideIcon, text: string) => (
    <span className="flex items-center gap-3">
      <Icon size={18} strokeWidth={1.5} aria-hidden className="shrink-0" />
      {text}
    </span>
  );

  const items: MenuItem[] = email
    ? [
        { href: "/bookings", label: withIcon(CalendarCheck, t("myBookings")), emphasis: true },
        { href: "/account", label: withIcon(CircleUserRound, t("account")) },
        { href: "/listings/new", label: withIcon(PlusCircle, t("listItem")) },
        ...(isAdmin ? [{ href: "/admin/settings", label: withIcon(Settings2, t("admin")) }] : []),
        { type: "separator" },
        { type: "button", label: withIcon(LogOut, t("signOut")), onSelect: () => void signOut() },
      ]
    : [
        { href: "/sign-up", label: withIcon(UserPlus, t("signUp")), emphasis: true },
        { href: "/sign-in", label: withIcon(LogIn, t("signIn")) },
        { type: "separator" },
        { href: "/listings/new", label: withIcon(PlusCircle, t("listItem")) },
      ];

  return (
    <Menu
      triggerLabel={t("menuLabel")}
      triggerClassName="flex h-11 items-center gap-2.5 rounded-full border border-border bg-surface ps-3.5 pe-1.5 text-foreground transition-shadow duration-200 hover:shadow-card aria-expanded:shadow-card"
      trigger={
        <>
          <MenuIcon size={16} strokeWidth={2} aria-hidden />
          {email ? (
            <Avatar name={email} size="sm" />
          ) : (
            <GlyphAvatar size="sm" />
          )}
        </>
      }
      items={items}
    />
  );
}

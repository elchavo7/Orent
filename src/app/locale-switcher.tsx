"use client";

import { useRouter } from "next/navigation";
import { LOCALE_COOKIE, type Locale } from "@/i18n/locale";

// Writes the locale cookie next-intl's request config reads, then asks the
// server to re-render with it. No next-intl routing involved — see
// CLAUDE.md Phase 10 (cookie-based locale negotiation, no /[locale] segment).
export function LocaleSwitcher({ locale }: { locale: Locale }) {
  const router = useRouter();

  function setLocale(next: Locale) {
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000`;
    router.refresh();
  }

  return (
    <div className="flex gap-2 text-sm">
      <button
        onClick={() => setLocale("he")}
        disabled={locale === "he"}
        aria-current={locale === "he"}
        className="underline disabled:no-underline disabled:opacity-50"
      >
        עברית
      </button>
      <button
        onClick={() => setLocale("en")}
        disabled={locale === "en"}
        aria-current={locale === "en"}
        className="underline disabled:no-underline disabled:opacity-50"
      >
        English
      </button>
    </div>
  );
}

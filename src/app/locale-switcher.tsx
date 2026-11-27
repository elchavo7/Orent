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
    <div className="flex items-center gap-0.5 rounded-full border border-border bg-surface-muted p-0.5 text-sm">
      <button
        onClick={() => setLocale("he")}
        disabled={locale === "he"}
        aria-current={locale === "he"}
        className={
          locale === "he"
            ? "rounded-full bg-surface px-3 py-1 font-medium text-foreground shadow-sm"
            : "rounded-full px-3 py-1 text-muted-foreground transition-colors hover:text-foreground"
        }
      >
        עברית
      </button>
      <button
        onClick={() => setLocale("en")}
        disabled={locale === "en"}
        aria-current={locale === "en"}
        className={
          locale === "en"
            ? "rounded-full bg-surface px-3 py-1 font-medium text-foreground shadow-sm"
            : "rounded-full px-3 py-1 text-muted-foreground transition-colors hover:text-foreground"
        }
      >
        English
      </button>
    </div>
  );
}

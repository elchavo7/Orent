"use client";

import { Check, Globe } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { Menu } from "@/components/ui/menu";
import { LOCALE_COOKIE, type Locale } from "@/i18n/locale";

// Endonyms: each language is always named in itself, so they are deliberately
// not run through the message catalog.
const LANGUAGES: { locale: Locale; name: string }[] = [
  { locale: "he", name: "עברית" },
  { locale: "en", name: "English" },
];

function writeLocaleCookie(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000`;
}

// Globe button → language menu. Writes the locale cookie next-intl's request
// config reads, then asks the server to re-render with it. No next-intl
// routing involved — see CLAUDE.md Phase 10 (cookie-based locale
// negotiation, no /[locale] segment).
export function LocaleSwitcher({
  locale,
  align = "end",
  placement = "below",
}: {
  locale: Locale;
  align?: "start" | "end";
  /** "above" for the footer, where there's no room below the trigger. */
  placement?: "below" | "above";
}) {
  const t = useTranslations("nav");
  const router = useRouter();

  function setLocale(next: Locale) {
    if (next === locale) return;
    writeLocaleCookie(next);
    router.refresh();
  }

  return (
    <Menu
      triggerLabel={t("languageLabel")}
      triggerClassName="flex size-10 items-center justify-center rounded-full text-foreground transition-colors duration-200 hover:bg-surface-muted"
      trigger={<Globe size={18} strokeWidth={1.5} aria-hidden />}
      align={align}
      menuClassName={
        placement === "above"
          ? "min-w-44 top-auto! bottom-full mt-0! mb-2"
          : "min-w-44"
      }
      items={LANGUAGES.map(({ locale: value, name }) => ({
        type: "button" as const,
        emphasis: value === locale,
        onSelect: () => setLocale(value),
        label: (
          <span
            lang={value}
            className="flex w-full items-center justify-between gap-4"
          >
            {name}
            {value === locale && (
              <>
                <Check size={16} strokeWidth={1.75} aria-hidden />
                <span className="sr-only">{t("currentLanguage")}</span>
              </>
            )}
          </span>
        ),
      }))}
    />
  );
}

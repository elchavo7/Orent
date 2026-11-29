import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { LocaleSwitcher } from "../locale-switcher";

const linkClass =
  "transition-colors duration-150 hover:text-foreground hover:underline underline-offset-4";

// Quiet site footer: copyright, the two legal documents, and the language
// menu (the header hides it on the narrowest screens).
export async function SiteFooter() {
  const t = await getTranslations("footer");
  const locale = await getLocale();

  return (
    // A page with a fixed mobile action bar marks it data-mobile-action-bar;
    // pad the footer so the bar never covers it (the bar is hidden from lg).
    <footer className="mt-auto border-t border-border bg-surface-muted [body:has([data-mobile-action-bar])_&]:pb-20 lg:[body:has([data-mobile-action-bar])_&]:pb-0">
      <Container size="wide" className="flex flex-col-reverse gap-3 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:gap-4">
        <div className="-ms-2.5">
          <LocaleSwitcher
            locale={locale === "en" ? "en" : "he"}
            align="start"
            placement="above"
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span>{t("copyright", { year: new Date().getFullYear() })}</span>
          <span aria-hidden>·</span>
          <nav aria-label={t("navLabel")} className="contents">
            <Link href="/legal/terms" className={linkClass}>
              {t("terms")}
            </Link>
            <span aria-hidden>·</span>
            <Link href="/legal/rental-agreement" className={linkClass}>
              {t("rentalAgreement")}
            </Link>
          </nav>
        </div>
      </Container>
    </footer>
  );
}

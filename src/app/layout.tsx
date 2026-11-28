import type { Metadata } from "next";
import { Rubik } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";
import { SiteFooter } from "./_components/site-footer";
import { SiteHeader } from "./_components/site-header";
import "./globals.css";

// Rubik: one family for the whole UI (Operate mode — headings, labels,
// buttons, body, data all share it). Chosen for genuine Hebrew + Latin
// support, since Hebrew/RTL is the default locale, not an afterthought.
const rubik = Rubik({
  variable: "--font-rubik",
  subsets: ["latin", "hebrew"],
});

export const metadata: Metadata = {
  title: "O Rent",
  description: "Rental marketplace for Israel",
};

// Locale is negotiated from a cookie (default Hebrew/RTL) — see
// src/i18n/request.ts and CLAUDE.md Phase 10. No /[locale] route segment:
// next-intl's App Router "without i18n routing" setup.
export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();

  return (
    <html
      lang={locale}
      dir={locale === "he" ? "rtl" : "ltr"}
      className={`${rubik.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <NextIntlClientProvider>
          <SiteHeader />
          {children}
          <SiteFooter />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

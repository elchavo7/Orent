import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";
import Link from "next/link";
import { LocaleSwitcher } from "./locale-switcher";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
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
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <NextIntlClientProvider>
          <header className="flex items-center justify-between border-b border-zinc-200 px-4 py-2 dark:border-zinc-800">
            <Link href="/" className="font-semibold">
              O Rent
            </Link>
            <LocaleSwitcher locale={locale === "he" ? "he" : "en"} />
          </header>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

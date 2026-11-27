// Locale constants shared by server config (src/i18n/request.ts) and client
// code (the locale switcher). Kept free of server-only imports (next/headers)
// so client components can import it without pulling those into the bundle.
export const SUPPORTED_LOCALES = ["he", "en"] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "he";
export const LOCALE_COOKIE = "NEXT_LOCALE";

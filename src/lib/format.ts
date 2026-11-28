// Shared display formatters — one place so ₪ amounts and dates read the same
// on every screen.

// Drops trailing ".00" for whole numbers but keeps cents otherwise.
export function formatPrice(value: string | number): string {
  const n = typeof value === "string" ? Number(value) : value;
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
}

// "₪120" — the shekel sign is placed before the number in both locales.
export function formatShekels(value: string | number): string {
  return `₪${formatPrice(value)}`;
}

function dateLocale(locale: string): string {
  return locale === "en" ? "en-US" : "he-IL";
}

// "12 Mar 2026" style, locale-aware.
export function formatDate(value: string | Date, locale: string): string {
  return new Date(value).toLocaleDateString(dateLocale(locale), {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// "12–15 Mar" when within one month, else "28 Mar – 2 Apr". Uses the
// built-in range formatter so RTL ordering/punctuation stays correct.
export function formatDateRange(start: string | Date, end: string | Date, locale: string): string {
  const fmt = new Intl.DateTimeFormat(dateLocale(locale), { day: "numeric", month: "short" });
  return fmt.formatRange(new Date(start), new Date(end));
}

// "March 2026" — e.g. "member since".
export function formatMonthYear(value: string | Date, locale: string): string {
  return new Date(value).toLocaleDateString(dateLocale(locale), { month: "long", year: "numeric" });
}

// Return-to target for ?next= (sign-in, sign-up, OAuth callback, phone
// verification). Only same-origin relative paths are accepted: must start
// with "/" but not "//" (protocol-relative) or "/\" (browsers treat "\" as
// "/"). Anything else falls back to the default landing page.
export const DEFAULT_NEXT = "/account";

export function safeNext(value: string | string[] | null | undefined): string | null {
  const v = Array.isArray(value) ? value[0] : value;
  if (!v || !v.startsWith("/") || v.startsWith("//") || v.startsWith("/\\")) return null;
  return v;
}

// Appends ?next= to an internal href only when there is a real target, so the
// default flows keep their exact URLs.
export function withNext(href: string, next: string | null) {
  if (!next) return href;
  return `${href}${href.includes("?") ? "&" : "?"}next=${encodeURIComponent(next)}`;
}

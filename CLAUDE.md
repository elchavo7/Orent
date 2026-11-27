# O Rent

Peer-to-peer / B2B2C rental marketplace for Israel. Owners (individuals or businesses) list items; renters book them for a fixed period; platform takes a commission on completed transactions. Core workflow: **Listing → Discovery → Booking → Delivery & Return**.

Business vision source: `docs/מסמך חזון הרעיון ונתונים O rent.docx` (Hebrew, client-provided). V1 scope: `docs/v1-plan.md`. Build order: `docs/implementation-plan.md`.

## Stack

- Next.js + TypeScript, end to end (frontend + API routes). No separate backend service.
- Postgres (Supabase or Neon). JSONB for variable/per-category data — see "Category modularity" below.
- Supabase Storage or Cloudflare R2 for photos.
- Supabase Auth: email/password + Google OAuth. Phone-number OTP verification gates listing/booking actions.
- Hosted on Vercel.
- Token-based (JWT) API — never couple the API to server-only session cookies. A future native app must be able to consume the same API with no backend rework.

## Architectural principles (apply beyond v1, not just the pilot)

- **Config over hardcode.** Anything the business will plausibly want to tune without a deploy — commission %, cancellation cutoff hours, damage-claim window hours, listing-moderation on/off, payment mode (mock/live) — lives in a settings table/admin UI, not a code constant.
- **Category modularity.** Categories are data: a schema definition (fields, types, required-ness, deposit requirement) per category, stored in the DB, not a hardcoded table-per-category or a wall of nullable columns. Adding a category is adding a schema record. There is no visual/no-code category builder yet — that's a separate, larger feature if it's ever needed.
- **Payments behind an interface.** All payment operations (capture, hold, release, payout) go through one provider interface with swappable implementations: `mock` (default — simulates everything, touches no real money) and `live` (real PSP calls). Switching is a config flag. Never special-case "mock mode" with parallel/divergent logic.
- **Trust mechanics are core product, not edge cases.** Deposit holds, damage claims, cancellations, and pickup/return confirmation are first-class flows with their own state, not afterthoughts bolted onto a "booking" status field.
- **i18n is a real framework, not hardcoded strings**, even though v1 only ships Hebrew (primary, RTL) + English (UI chrome only). Don't hardcode Hebrew copy directly in components.
- Don't build infrastructure for scale or flexibility the business hasn't asked for yet (no event-tracking pipeline, no automated arbitration, no courier integration, no KYC vendor) — see `docs/v1-plan.md` → "Explicitly deferred" for the current list, and don't un-defer something there without checking in first.

## Payments & identity — vendor notes

- Planned PSP: **Tranzila** (marketplace split-pay + auth-hold deposit support, Israeli card rails). Mechanics not yet confirmed directly with the vendor — don't assume API details not already verified; confirm before writing the `live` provider implementation.
- Planned KYC vendor (when automation is justified by volume): **Didit** (cheapest self-serve option found, explicit Teudat Zehut support). Not integrated in v1 — manual ID photo review by admin until then.

## What this is not (yet)

No native mobile app, no live payments, no automated KYC, no in-app chat, no courier/logistics integration, no lawyer-reviewed legal docs, no dedicated analytics pipeline. See `docs/v1-plan.md` for the full list and why each is deferred rather than missing by accident.

# O Rent — V1 Implementation Plan

Build order for the scope defined in `docs/v1-plan.md`. Conventions and stack are in `CLAUDE.md` — read that first. Phases are ordered by dependency; within a phase, items can go in any order. Each phase lists a "done when" check — treat that as the exit criteria before moving on.

## Phase 0 — Project scaffolding

- Init Next.js + TypeScript project, Tailwind (with RTL support configured as the default direction).
- Set up Supabase project (Auth, Postgres, Storage) and connect via env vars.
- Pick and wire an ORM/query layer (Prisma or Drizzle) against Postgres.
- ESLint/Prettier, basic CI check (typecheck + lint) if convenient.
- `.env.example` documenting every required env var (Supabase keys, future Tranzila keys left as placeholders).

**Done when**: a blank Next.js page renders RTL, connects to Supabase, and a trivial DB read/write round-trips.

## Phase 1 — Core schema

Design and migrate the following tables (names indicative, adjust as needed):

- `users` — extends Supabase Auth user; phone number, phone_verified, id_photo_url, id_verified (admin-set), is_business (cosmetic flag).
- `categories` — id, name (he/en), json schema definition (fields/types/required/deposit-required).
- `listings` — owner_id, category_id, title, description, photos[], price_per_day, min_rental_days, deposit_amount, location_area (public), location_exact (private, revealed post-confirmation), attributes (JSONB, validated against the listing's category schema), status (draft/published/paused).
- `bookings` — listing_id, renter_id, status (requested/approved/rejected/confirmed/picked_up/returned/completed/cancelled/disputed), start_date, end_date, rental_fee, deposit_amount, commission_rate_snapshot.
- `booking_events` — append-only log: pickup confirmation (+photo), return confirmation (+photo), cancellation, late-return flag, damage claim (+evidence), admin resolution notes.
- `reviews` — booking_id, author_id, target_id, rating, comment.
- `settings` — single-row or key/value table: commission_rate (default 12), cancellation_cutoff_hours (default 48), claim_window_hours (default 48), listing_moderation_enabled (default false), payment_mode (default 'mock').

**Done when**: migrations run clean; seed script inserts the two pilot categories (fashion/evening-wear, event equipment) with real schema definitions and default settings row.

## Phase 2 — Auth & verification

- Wire Supabase Auth: email/password + Google OAuth.
- Phone OTP verification flow; gate listing-creation and booking-request actions on `phone_verified`.
- ID photo upload during onboarding; admin-only endpoint/page to mark `id_verified` after manual review.

**Done when**: a user can sign up (email or Google), verify phone via OTP, and is blocked from listing/booking until verified; an admin can view a pending ID photo and flip `id_verified`.

## Phase 3 — Listings

- Listing creation form: dynamic fields generated from the selected category's JSON schema, plus the universal fields (photos, price/day, min days, deposit, location).
- Public browse/search: filter by category, date-range availability, area, price. Map/list views show `location_area` only, never `location_exact`.
- Listing detail page.
- Moderation: respect `settings.listing_moderation_enabled` — when true, new listings start `draft`/pending and need admin approval to become `published`; when false (the default), publish immediately.
- Admin page: toggle `listing_moderation_enabled`, and a review queue that only matters when it's on.

**Done when**: a verified user can create a listing in either pilot category, it appears in search respecting the moderation setting, and exact address never leaks to the public view.

## Phase 4 — Booking request & approval

- Availability check: block requests overlapping an already-confirmed booking for that listing.
- Request-to-book flow: renter submits a request — no charge yet.
- Lessor approve/reject UI + notification (email).
- On approval: capture rental fee and place deposit auth-hold, both through the payment-provider interface (Phase 6) — build this phase against the `mock` implementation first if Phase 6 isn't done yet, swap later.
- Booking status machine: requested → approved/rejected → confirmed.

**Done when**: a full request → approve → confirmed cycle works end to end against the mock payment provider, with overlapping-date requests correctly rejected.

## Phase 5 — Cancellations

- Renter cancel before approval: free, no charge was made.
- Renter cancel after approval: full refund if now is more than `cancellation_cutoff_hours` before `start_date`, otherwise no refund. Refund goes through the payment-provider interface.
- Lessor cancel after approval: full refund to renter, and an entry logged against the lessor (visible on their record — exact surfacing of this history is a judgment call, keep it simple).

**Done when**: all three cancellation paths produce the correct refund outcome and status transition, verified against the cutoff setting (not a hardcoded number).

## Phase 6 — Payment provider abstraction

- Define one interface: `capture`, `hold`, `release`, `payout`, `refund`.
- `MockPaymentProvider`: simulates every operation successfully (configurable to simulate failure for testing), no network calls, no real money.
- `TranzilaPaymentProvider`: stub matching the interface; real implementation blocked on the vendor call mentioned in `CLAUDE.md` — don't guess at undocumented API behavior, leave clearly marked TODOs citing what needs vendor confirmation (split-pay mechanics, Bit support).
- Provider selection driven by `settings.payment_mode` (`mock` default).
- Retrofit Phases 4–5 to go through this interface if they were built directly against mock logic earlier.

**Done when**: switching `payment_mode` in settings is the only change needed to swap provider implementations; no call site branches on mode directly.

## Phase 7 — Pickup, return, deposits, disputes

- Pickup confirmation: both renter and lessor confirm via the app (+ optional photo) → booking status `picked_up`.
- Return confirmation: same pattern → booking status `returned`, starts the `claim_window_hours` countdown.
- No claim filed within the window → deposit hold auto-releases, booking → `completed`, payout triggers (via provider interface).
- Damage claim: lessor files within the window with photo evidence → booking → `disputed`; admin resolution UI lets admin decide capture amount, releases remainder, then completes the booking and triggers payout.
- Late-return flag: lessor can flag an overdue item any time after the expected return date → routes into the same admin resolution queue as damage claims (no automated fee logic).

**Done when**: the full happy-path (pickup → return → window closes → payout) and the dispute path (pickup → return → claim filed → admin resolves → payout) both work against the mock provider.

## Phase 8 — Reviews

- After a booking reaches `completed`, prompt both renter and lessor for a 1–5 star rating + optional comment about each other.
- Display aggregate rating + reviews on user profile and listing pages.

**Done when**: a completed booking allows both sides to leave one review each, and it's visible where expected.

## Phase 9 — Notifications

- Email on: booking requested, approved, rejected, pickup/return reminders, claim-window updates, payout confirmation, cancellation.
- Pick one transactional email provider (e.g., Resend) — not specified yet, use judgment, keep it swappable.

**Done when**: every status transition in Phases 4–7 fires the corresponding email in at least a dev/test inbox.

## Phase 10 — i18n

- Set up a real i18n framework (e.g. `next-intl`). Hebrew as default locale, RTL; English as secondary locale, LTR, UI-chrome strings only.
- Locale switcher; listing content (titles/descriptions) never gets translated or duplicated per-locale — it's stored and displayed as authored.

**Done when**: toggling locale switches all chrome (nav, buttons, system messages, static pages) and flips text direction, while listing content is unaffected.

## Phase 11 — Admin panel

Consolidate what earlier phases already built admin-facing pieces for, into one coherent internal area:

- Settings management (commission rate, cutoffs, moderation toggle, payment mode).
- Listing moderation queue (relevant only when moderation is on).
- ID-verification review queue.
- Damage-claim / late-return resolution queue.
- Basic metrics view: available items, booking rate from views, repeat-rental frequency, average transaction value, cancellation rate, net revenue per transaction — direct SQL queries/views, no analytics pipeline.

**Done when**: a single admin (you) can run the pilot day-to-day from this area without touching the database directly.

## Phase 12 — Legal content & location privacy check

- Static pages: Terms of Service, rental agreement — template content, clearly marked pilot-stage.
- Audit every surface that shows listing location and confirm `location_exact` is genuinely never sent to the client until a booking is confirmed (not just hidden in the UI — check the API response itself).

**Done when**: legal pages exist and are linked from signup/booking flows; a network-tab check confirms exact address isn't present in any pre-confirmation API response.

## Phase 13 — End-to-end pass & deploy

- Walk the full lifecycle manually: signup → verify → list → browse → request → approve → pay (mock) → pickup → return → review, plus the cancellation and dispute paths.
- Deploy to Vercel against the real Supabase project (still `payment_mode = mock`).
- Re-read `docs/v1-plan.md` "Explicitly deferred" list — confirm nothing on it got pulled in by accident, and nothing in v1 scope got dropped.

**Done when**: the pilot is live, usable end to end with mock payments, and matches the agreed v1 plan.

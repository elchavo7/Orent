# O Rent — V1 Plan

Source vision doc: `docs/מסמך חזון הרעיון ונתונים O rent.docx` (client-provided business vision — Hebrew). This document translates that vision into a buildable v1 scope. Decisions below came out of a structured design review (see conversation history / grill session) and are considered settled unless revisited explicitly.

## What O Rent is

A peer-to-peer / B2B2C rental marketplace for Israel. Owners (individuals or businesses) list items for rent; renters book them for a defined period. Platform takes a commission on completed transactions. Core workflow: **Listing → Discovery → Booking → Delivery & Return**.

Launch categories (per the vision doc): fashion/evening-wear, event equipment. One pilot region. These are configuration, not hardcoded constraints — see "Modularity" below.

## Scope & go-to-market

- Both individuals and businesses can list, under one account type. "Business" is a cosmetic profile badge only in v1 — no invoicing, multi-location inventory, or separate feature set.
- Pilot categories and region are real data (category schema + location field), not hardcoded — expanding categories/regions later is a config/content change, not a rebuild.

## Platform & architecture

- **Surface**: Web-first, mobile-responsive. Native iOS/Android planned later as clients of the same API — not in v1 scope, but the API must be built so this is possible without rework.
- **Stack**: Next.js + TypeScript end-to-end. Postgres (Supabase or Neon) — JSONB used for per-category listing attributes. Object storage via Supabase Storage or Cloudflare R2 for photos. Hosted on Vercel.
- **API shape**: Token-based (JWT) API from day one, consumed by the web frontend like any other client. No server-only session-cookie coupling.
- **Modularity**: Category definitions are structured data (a JSON schema per category: fields, types, required-ness, deposit requirement), not hardcoded tables per category. No visual/no-code category builder in v1 — adding a category means adding a schema record, not a migration.
- **Auth**: Email/password + Google sign-in (via Supabase Auth). Phone-number OTP verification required before a user can list or book.
- **i18n**: Hebrew is the default/primary locale (RTL). English is supported via a real i18n framework (not hardcoded strings) but covers UI chrome only — nav, buttons, system messages, static pages. User-generated listing content (titles/descriptions) stays exactly as the author wrote it; no dual-language entry requirement, no machine translation.

## Trust, money, and risk

These are treated as core product surface, not edge cases — the vision doc explicitly flags trust, damage/loss, cancellations, and privacy/consumer-law compliance as part of the product, not details to defer.

- **Identity verification**: No automated KYC vendor in v1. Phone OTP + manual visual review of an uploaded ID photo by the admin before a user's first transaction. (Researched options for later: Didit ~$0.33/check, self-serve, explicit Teudat Zehut support, cheapest fit if/when volume justifies automating this.)
- **Payments**: Tranzila is the planned PSP — it's the only Israeli option found with both a documented marketplace split-pay product (for commission payout) and a documented authorization-hold transaction type (for deposits), plus standard Israeli card support. **Not yet confirmed** with Tranzila directly (split-pay mechanics, Bit support) — needs a vendor call before the live integration is finalized.
- **Payment mode**: A single payment-provider interface (capture, hold, release, payout) with two implementations — `mock` (default, simulates all outcomes, touches no real money) and `live` (real Tranzila calls). Switching is a config flag, not a code change.
- **Deposit handling**: An authorization hold (mocked for now) is placed for the lessor-set deposit amount at booking confirmation. After return, the lessor has a 48-hour window (tunable setting) to file a damage claim with photo evidence. No claim → hold auto-releases. Claim filed → admin manually reviews evidence from both sides and decides capture amount. No automated arbitration in v1.
- **Rental fee / payout timing**: Rental fee is captured at lessor approval. Lessor payout (fee minus commission) releases automatically once return is confirmed AND the claim window closes with no claim filed. A filed claim holds the payout until admin resolves it.
- **Commission**: Global, admin-configurable percentage (not hardcoded). Default 12% (the vision doc's own illustrative figure) for the pilot; adjustable without a code change.
- **Pickup/return documentation**: Every booking requires a lightweight in-app confirmation from both parties at pickup ("item received, condition noted" + optional photo) and again at return. This is routine, not reactive — evidence exists for every transaction, not only ones that end in a dispute.
- **Cancellations**: Free before lessor approval (nothing charged yet). After approval: renter cancelling >48h before rental start gets a full refund, <48h gets none (cutoff is a tunable setting, same pattern as the claim window). Lessor cancelling a confirmed booking triggers a full refund to the renter and is logged against the lessor's record — no monetary penalty in v1, just visible history.
- **Late returns**: No automated late-fee calculation in v1. Lessor flags an overdue item through the same manual-review channel as damage claims; admin resolves case-by-case.
- **Listing moderation**: Admin-togglable review queue, **default OFF** (listings auto-publish) for the soft launch. Admin can switch to manual-approval mode without a deploy.
- **Location privacy**: Public listing/search views show only an approximate area (neighborhood/city). Exact address/meeting point is revealed to the renter only after booking confirmation.
- **Legal documents**: Template/standard Terms of Service and rental agreement for the pilot, clearly marked as pilot-stage. **Must be replaced with lawyer-reviewed versions before operating above pilot volume or switching payments to `live` mode.**

## Product surface

- **Delivery/return**: Pure peer-to-peer handoff (meet up or lessor's own drop-off). No courier/logistics integration in v1.
- **Coordination**: Each party's phone number is revealed to the other once a booking is confirmed; they coordinate by phone/WhatsApp outside the app. No in-app chat in v1.
- **Reviews**: Simple 1–5 star + optional comment, left by both renter and lessor after a completed transaction, visible on profiles/listings.
- **Notifications**: Email only in v1 (booking requests, approvals, reminders, claim updates). SMS/push deferred until there's data showing email isn't fast enough.
- **Pricing**: Price-per-day only, with an optional minimum-rental-days field. No tiered pricing (weekend/weekly rates) in v1.
- **Availability**: Confirmed bookings block overlapping dates for that listing (no double-booking).
- **Metrics**: The pilot metrics the vision doc calls for (available-item count, booking rate from views, repeat-rental frequency, average transaction value, cancellation rate, net revenue per transaction) are answered via direct SQL against Postgres — reasonable at pilot volume. No dedicated analytics/event pipeline. Prometheus/Grafana is a separate, later concern for *operational* health (latency, error rates) if ever needed — it's not a fit for these dimensional business metrics (label-cardinality limits, no joins, pull-based scraping doesn't fit a serverless/Vercel deployment anyway).

## Explicitly deferred (not v1, revisit with real data)

- Native mobile apps (API is built to support them later)
- Automated KYC vendor integration
- Live (real-money) payments — ships behind a mock flag
- In-app chat
- Automated damage/late-fee arbitration
- Tiered pricing
- Courier/logistics integration
- Lawyer-reviewed legal documents
- Visual/no-code category builder
- Dedicated analytics/event-tracking pipeline

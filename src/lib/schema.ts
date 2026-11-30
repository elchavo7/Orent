import {
  boolean,
  date,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

// `users.id` maps to `auth.users.id` (Supabase Auth, lives in the `auth`
// schema). Drizzle can't FK across schemas here, so this is a plain uuid PK
// with no DB-level constraint — the app is responsible for keeping it in
// sync with auth.users.
export const users = pgTable("users", {
  id: uuid("id").primaryKey(),
  phone: text("phone"),
  phoneVerified: boolean("phone_verified").default(false).notNull(),
  idPhotoUrl: text("id_photo_url"),
  idVerified: boolean("id_verified").default(false).notNull(),
  isBusiness: boolean("is_business").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  nameHe: text("name_he").notNull(),
  nameEn: text("name_en").notNull(),
  schemaDefinition: jsonb("schema_definition").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const listingStatusEnum = pgEnum("listing_status", [
  "draft",
  "published",
  "paused",
]);

export const listings = pgTable("listings", {
  id: uuid("id").primaryKey().defaultRandom(),
  ownerId: uuid("owner_id")
    .references(() => users.id)
    .notNull(),
  categoryId: integer("category_id")
    .references(() => categories.id)
    .notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  photos: text("photos").array().notNull().default([]),
  pricePerDay: numeric("price_per_day", { precision: 10, scale: 2 }).notNull(),
  minRentalDays: integer("min_rental_days").default(1).notNull(),
  depositAmount: numeric("deposit_amount", { precision: 10, scale: 2 })
    .default("0")
    .notNull(),
  locationArea: text("location_area").notNull(),
  // Private — exact meeting point, only ever selected server-side after a
  // booking is confirmed. Never return this column in a pre-confirmation API
  // response (Phase 3/12 query-layer concern).
  locationExact: text("location_exact"),
  attributes: jsonb("attributes").notNull(),
  status: listingStatusEnum("status").default("draft").notNull(),
  // Plain counter, incremented on each detail-page view — not an analytics
  // pipeline, just enough to compute the "booking rate from views" pilot
  // metric (docs/v1-plan.md's "Metrics" list).
  viewCount: integer("view_count").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const bookingStatusEnum = pgEnum("booking_status", [
  "requested",
  "approved",
  "rejected",
  "confirmed",
  "picked_up",
  "returned",
  "completed",
  "cancelled",
  "disputed",
]);

export const bookings = pgTable("bookings", {
  id: uuid("id").primaryKey().defaultRandom(),
  listingId: uuid("listing_id")
    .references(() => listings.id)
    .notNull(),
  renterId: uuid("renter_id")
    .references(() => users.id)
    .notNull(),
  status: bookingStatusEnum("status").default("requested").notNull(),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  rentalFee: numeric("rental_fee", { precision: 10, scale: 2 }).notNull(),
  depositAmount: numeric("deposit_amount", { precision: 10, scale: 2 }).notNull(),
  // The global commission % at the time of approval — snapshotted because
  // settings.commission_rate can change later and historical bookings must
  // keep what applied then.
  commissionRateSnapshot: numeric("commission_rate_snapshot", {
    precision: 5,
    scale: 2,
  }),
  // Payment-provider-returned ids, needed to act on this booking's money
  // later (refund the captured fee, release/partially-capture the deposit
  // hold, pay out the lessor). Set once the corresponding provider call
  // succeeds; null until then.
  paymentTransactionId: text("payment_transaction_id"),
  depositHoldId: text("deposit_hold_id"),
  payoutId: text("payout_id"),
  refundId: text("refund_id"),
  // Set when both parties have confirmed return — anchors the claim-window
  // countdown (settings.claim_window_hours after this moment).
  returnedAt: timestamp("returned_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

// Append-only event log — no updated_at, no update/delete usage expected.
export const bookingEvents = pgTable("booking_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  bookingId: uuid("booking_id")
    .references(() => bookings.id)
    .notNull(),
  type: text("type").notNull(),
  actorId: uuid("actor_id").references(() => users.id),
  photoUrl: text("photo_url"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const reviews = pgTable("reviews", {
  id: uuid("id").primaryKey().defaultRandom(),
  bookingId: uuid("booking_id")
    .references(() => bookings.id)
    .notNull(),
  authorId: uuid("author_id")
    .references(() => users.id)
    .notNull(),
  targetId: uuid("target_id")
    .references(() => users.id)
    .notNull(),
  rating: integer("rating").notNull(),
  comment: text("comment"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

// Single-row table — id is always 1 by convention.
export const settings = pgTable("settings", {
  id: integer("id").primaryKey(),
  commissionRate: numeric("commission_rate", { precision: 5, scale: 2 })
    .default("12")
    .notNull(),
  cancellationCutoffHours: integer("cancellation_cutoff_hours")
    .default(48)
    .notNull(),
  claimWindowHours: integer("claim_window_hours").default(48).notNull(),
  listingModerationEnabled: boolean("listing_moderation_enabled")
    .default(false)
    .notNull(),
  paymentMode: text("payment_mode").default("mock").notNull(),
  // Off only while SMS OTP isn't set up yet (pilot testing).
  phoneVerificationRequired: boolean("phone_verification_required")
    .default(true)
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

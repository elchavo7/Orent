ALTER TABLE "bookings" ADD COLUMN "payment_transaction_id" text;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "deposit_hold_id" text;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "payout_id" text;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "refund_id" text;
// Payment provider interface. See CLAUDE.md "Payments behind an interface" and
// docs/v1-plan.md "Trust, money, and risk" for the product semantics these
// methods map to. All money amounts are integer cents — never floats.
//
// Every method returns a result object rather than throwing, because a real
// PSP failure (card declined, hold expired, etc.) is a normal outcome callers
// must branch on, not an exceptional one.

export type PaymentResult = {
  success: boolean;
  /** Present when success is false — human-readable reason for logging/UI. */
  failureReason?: string;
};

export interface PaymentProvider {
  /** Captures the rental fee at lessor approval. */
  capture(params: {
    bookingId: string;
    amountCents: number;
  }): Promise<PaymentResult & { transactionId: string }>;

  /** Places a deposit authorization hold at booking confirmation. */
  hold(params: {
    bookingId: string;
    amountCents: number;
  }): Promise<PaymentResult & { holdId: string }>;

  /**
   * Releases a deposit hold back to the renter. Omit `amountCents` to
   * release the full hold. Pass a smaller `amountCents` for a partial
   * release after a damage-claim resolution — the difference between the
   * original hold and the released amount is the admin-decided damage
   * capture, which stays with the platform for payout to the lessor.
   */
  release(params: {
    holdId: string;
    amountCents?: number;
  }): Promise<PaymentResult>;

  /** Pays out the lessor (rental fee minus commission) after return + claim window close. */
  payout(params: {
    bookingId: string;
    amountCents: number;
  }): Promise<PaymentResult & { payoutId: string }>;

  /** Refunds the renter on cancellation, against the original captured transaction. */
  refund(params: {
    transactionId: string;
    amountCents: number;
  }): Promise<PaymentResult & { refundId: string }>;
}

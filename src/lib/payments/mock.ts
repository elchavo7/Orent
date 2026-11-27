import type { PaymentProvider, PaymentResult } from "./types";

// Simulates every payment operation with no network calls and no real money.
// Pass `simulateFailure: true` in any method's params to get a failure result
// back (as data, not a thrown error) for testing failure-handling paths.
export class MockPaymentProvider implements PaymentProvider {
  private fakeId(prefix: string): string {
    return `${prefix}_mock_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }

  private result(simulateFailure: boolean | undefined): PaymentResult {
    return simulateFailure
      ? { success: false, failureReason: "simulated failure" }
      : { success: true };
  }

  async capture(params: {
    bookingId: string;
    amountCents: number;
    simulateFailure?: boolean;
  }) {
    return {
      ...this.result(params.simulateFailure),
      transactionId: this.fakeId("txn"),
    };
  }

  async hold(params: {
    bookingId: string;
    amountCents: number;
    simulateFailure?: boolean;
  }) {
    return { ...this.result(params.simulateFailure), holdId: this.fakeId("hold") };
  }

  async release(params: {
    holdId: string;
    amountCents?: number;
    simulateFailure?: boolean;
  }) {
    return this.result(params.simulateFailure);
  }

  async payout(params: {
    bookingId: string;
    amountCents: number;
    simulateFailure?: boolean;
  }) {
    return {
      ...this.result(params.simulateFailure),
      payoutId: this.fakeId("payout"),
    };
  }

  async refund(params: {
    transactionId: string;
    amountCents: number;
    simulateFailure?: boolean;
  }) {
    return {
      ...this.result(params.simulateFailure),
      refundId: this.fakeId("refund"),
    };
  }
}

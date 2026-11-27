import type { PaymentProvider } from "./types";

// STUB — not a working implementation. Per CLAUDE.md ("Payments & identity —
// vendor notes"), Tranzila's marketplace split-pay mechanics (needed for
// commission payout) and Bit support have not been confirmed directly with
// the vendor. Do not guess at their API shape here; every method throws
// until that vendor call happens and a real implementation can be written
// against confirmed behavior.
export class TranzilaPaymentProvider implements PaymentProvider {
  private notImplemented(method: string): never {
    throw new Error(
      `TranzilaPaymentProvider.${method}: not implemented — needs a Tranzila vendor call to confirm API behavior before this can be written (see CLAUDE.md "Payments & identity — vendor notes"). Do not guess at API shape.`,
    );
  }

  async capture(): ReturnType<PaymentProvider["capture"]> {
    // TODO: confirm Tranzila's charge/capture API shape and Bit support with
    // the vendor before implementing.
    this.notImplemented("capture");
  }

  async hold(): ReturnType<PaymentProvider["hold"]> {
    // TODO: confirm Tranzila's authorization-hold transaction type with the
    // vendor before implementing.
    this.notImplemented("hold");
  }

  async release(): ReturnType<PaymentProvider["release"]> {
    // TODO: confirm how Tranzila releases/partially-releases an auth hold
    // with the vendor before implementing.
    this.notImplemented("release");
  }

  async payout(): ReturnType<PaymentProvider["payout"]> {
    // TODO: confirm Tranzila's marketplace split-pay mechanics (commission
    // split) with the vendor before implementing — unconfirmed per CLAUDE.md.
    this.notImplemented("payout");
  }

  async refund(): ReturnType<PaymentProvider["refund"]> {
    // TODO: confirm Tranzila's refund API shape with the vendor before
    // implementing.
    this.notImplemented("refund");
  }
}

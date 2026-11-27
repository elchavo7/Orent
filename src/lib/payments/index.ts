import { getDb } from "@/lib/db";
import { settings } from "@/lib/schema";
import type { PaymentProvider } from "./types";
import { MockPaymentProvider } from "./mock";
import { TranzilaPaymentProvider } from "./tranzila";

export type { PaymentProvider } from "./types";

// The only place that branches on settings.payment_mode. Callers everywhere
// else just use the returned PaymentProvider and never check the mode.
export async function getPaymentProvider(): Promise<PaymentProvider> {
  const db = getDb();
  const [row] = await db.select({ mode: settings.paymentMode }).from(settings).limit(1);
  const mode = row?.mode ?? "mock";

  switch (mode) {
    case "mock":
      return new MockPaymentProvider();
    case "live":
      return new TranzilaPaymentProvider();
    default:
      throw new Error(`Unrecognized settings.payment_mode: "${mode}"`);
  }
}

// Email provider interface, mirroring the payment-provider pattern in
// src/lib/payments/types.ts — one swappable interface, result objects
// instead of throwing, even though there's only one real implementation.

export type EmailResult = { success: boolean };

export interface EmailProvider {
  send(params: { to: string; subject: string; body: string }): Promise<EmailResult>;
}

import type { EmailProvider, EmailResult } from "./types";

// Used when RESEND_API_KEY is unset (local dev) — logs instead of sending,
// so notification code has a visible trace rather than a silent no-op.
export class ConsoleEmailProvider implements EmailProvider {
  async send(params: { to: string; subject: string; body: string }): Promise<EmailResult> {
    console.log(
      `[email:console] to=${params.to} subject="${params.subject}"\n${params.body}`,
    );
    return { success: true };
  }
}

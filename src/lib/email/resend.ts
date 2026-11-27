import { Resend } from "resend";
import type { EmailProvider, EmailResult } from "./types";

// shortcut: unverified placeholder sender address; replace once a sending
// domain is verified with Resend.
const FROM_ADDRESS = "O Rent <notifications@orent.co.il>";

export class ResendEmailProvider implements EmailProvider {
  private client = new Resend(process.env.RESEND_API_KEY);

  async send(params: { to: string; subject: string; body: string }): Promise<EmailResult> {
    try {
      const { error } = await this.client.emails.send({
        from: FROM_ADDRESS,
        to: params.to,
        subject: params.subject,
        text: params.body,
      });
      if (error) {
        console.error("[email:resend] send failed:", error);
        return { success: false };
      }
      return { success: true };
    } catch (err) {
      console.error("[email:resend] send threw:", err);
      return { success: false };
    }
  }
}

import type { EmailProvider } from "./types";
import { ResendEmailProvider } from "./resend";
import { ConsoleEmailProvider } from "./console";

export type { EmailProvider } from "./types";

// Env-presence switch, not a settings-table toggle like payments'
// mock/live: there's no product reason to flip email providers at runtime,
// this just keeps local dev from crashing or silently no-op'ing without a
// trace when no API key is configured.
export function getEmailProvider(): EmailProvider {
  return process.env.RESEND_API_KEY
    ? new ResendEmailProvider()
    : new ConsoleEmailProvider();
}

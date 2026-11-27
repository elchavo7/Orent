import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { users } from "@/lib/schema";

// Later phases (listing creation, booking requests) call this before
// allowing the action. Not wired into anything yet — those features don't
// exist.
export async function requirePhoneVerified(userId: string): Promise<boolean> {
  const db = getDb();
  const [row] = await db
    .select({ phoneVerified: users.phoneVerified })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return row?.phoneVerified ?? false;
}

// Single-pilot-admin check: no DB role column, just a comma-separated env
// var (see CLAUDE.md / implementation plan — this is the deliberate v1
// choice, not a placeholder).
export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const admins = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return admins.includes(email.toLowerCase());
}

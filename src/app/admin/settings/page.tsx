import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { settings } from "@/lib/schema";
import { SettingsForm } from "./settings-form";

// Admin gate lives in src/app/admin/layout.tsx.
export default async function AdminSettingsPage() {
  const db = getDb();
  const [row] = await db.select().from(settings).where(eq(settings.id, 1)).limit(1);

  return (
    <main className="flex flex-1 flex-col items-center gap-6 p-16">
      <h1 className="text-2xl font-semibold">הגדרות</h1>
      <SettingsForm
        commissionRate={row?.commissionRate ?? "12"}
        cancellationCutoffHours={row?.cancellationCutoffHours ?? 48}
        claimWindowHours={row?.claimWindowHours ?? 48}
        listingModerationEnabled={row?.listingModerationEnabled ?? false}
        paymentMode={row?.paymentMode ?? "mock"}
      />
      {row?.paymentMode === "live" && (
        <p className="max-w-md text-sm text-amber-700 dark:text-amber-400">
          הערה: מצב תשלומים אמיתי (live) עדיין לא מחובר בפועל ל-Tranzila — המימוש הנוכחי הוא stub,
          עד לאישור מנגנון התשלום מול הספק.
        </p>
      )}
    </main>
  );
}

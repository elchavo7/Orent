import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { settings } from "@/lib/schema";
import { SettingsForm } from "./settings-form";

// Admin gate lives in src/app/admin/layout.tsx.
export default async function AdminSettingsPage() {
  const db = getDb();
  const [row] = await db.select().from(settings).where(eq(settings.id, 1)).limit(1);

  return (
    <main className="flex flex-1 flex-col gap-6 p-6 md:p-10">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
        <h1 className="text-2xl font-semibold">הגדרות</h1>
        <SettingsForm
          commissionRate={row?.commissionRate ?? "12"}
          cancellationCutoffHours={row?.cancellationCutoffHours ?? 48}
          claimWindowHours={row?.claimWindowHours ?? 48}
          listingModerationEnabled={row?.listingModerationEnabled ?? false}
          paymentMode={row?.paymentMode ?? "mock"}
        />
      </div>
    </main>
  );
}

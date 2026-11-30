import { eq } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/ui/page-header";
import { getDb } from "@/lib/db";
import { settings } from "@/lib/schema";
import { SettingsForm } from "./settings-form";

// Admin gate lives in src/app/admin/layout.tsx.
export default async function AdminSettingsPage() {
  const t = await getTranslations("admin.settings");
  const db = getDb();
  const [row] = await db.select().from(settings).where(eq(settings.id, 1)).limit(1);

  return (
    <Container className="flex flex-col gap-8 py-8 sm:py-10">
      <PageHeader title={t("title")} description={t("description")} />
      <SettingsForm
        commissionRate={row?.commissionRate ?? "12"}
        cancellationCutoffHours={row?.cancellationCutoffHours ?? 48}
        claimWindowHours={row?.claimWindowHours ?? 48}
        listingModerationEnabled={row?.listingModerationEnabled ?? false}
        paymentMode={row?.paymentMode ?? "mock"}
        phoneVerificationRequired={row?.phoneVerificationRequired ?? true}
      />
    </Container>
  );
}

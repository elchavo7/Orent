import { eq } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/ui/page-header";
import { requirePhoneVerified } from "@/lib/auth/guards";
import type { CategorySchemaDefinition } from "@/lib/categories";
import { getDb } from "@/lib/db";
import { categories, settings } from "@/lib/schema";
import { createClient } from "@/lib/supabase/server";
import { ListingForm } from "./listing-form";

// Gated: signed-in + phone-verified only (see CLAUDE.md / implementation
// plan Phase 3). Category list + each category's schema_definition come
// straight from the DB — the form renders itself from that, no hardcoded
// per-category fields.
export default async function NewListingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in?next=%2Flistings%2Fnew");

  const verified = await requirePhoneVerified(user.id);
  if (!verified) redirect("/onboarding/phone?next=%2Flistings%2Fnew");

  const db = getDb();
  const rows = await db
    .select({
      id: categories.id,
      nameHe: categories.nameHe,
      nameEn: categories.nameEn,
      schemaDefinition: categories.schemaDefinition,
    })
    .from(categories);
  const cats = rows.map((row) => ({
    ...row,
    schemaDefinition: row.schemaDefinition as CategorySchemaDefinition,
  }));

  // Read-only: tells the owner up front if publishing goes to review first
  // (createListing decides the actual status from the same setting).
  const [settingsRow] = await db
    .select({ moderation: settings.listingModerationEnabled })
    .from(settings)
    .where(eq(settings.id, 1))
    .limit(1);

  const t = await getTranslations("listingsNew");

  return (
    <Container size="narrow" className="flex flex-col gap-8 pt-8 sm:pt-12">
      <PageHeader title={t("title")} description={t("subtitle")} />
      {settingsRow?.moderation && <Alert tone="info">{t("moderationNote")}</Alert>}
      <ListingForm categories={cats} />
    </Container>
  );
}

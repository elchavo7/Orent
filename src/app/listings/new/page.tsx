import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { requirePhoneVerified } from "@/lib/auth/guards";
import type { CategorySchemaDefinition } from "@/lib/categories";
import { getDb } from "@/lib/db";
import { categories } from "@/lib/schema";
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
  if (!user) redirect("/sign-in");

  const verified = await requirePhoneVerified(user.id);
  if (!verified) redirect("/onboarding/phone");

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

  const t = await getTranslations("listingsNew");

  return (
    <main className="flex flex-1 flex-col items-center gap-6 p-16">
      <h1 className="text-2xl font-semibold">{t("title")}</h1>
      <ListingForm categories={cats} />
    </main>
  );
}

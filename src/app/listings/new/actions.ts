"use server";

import { eq } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { requirePhoneVerified } from "@/lib/auth/guards";
import { coerceAttribute, type CategorySchemaDefinition } from "@/lib/categories";
import { getDb } from "@/lib/db";
import { categories, listings, settings } from "@/lib/schema";
import { createClient } from "@/lib/supabase/server";

export type CreateListingInput = {
  categoryId: number;
  title: string;
  description: string;
  pricePerDay: string;
  minRentalDays: string;
  depositAmount: string;
  locationArea: string;
  locationExact: string;
  photos: string[];
  attributes: Record<string, string | boolean>;
};

type Result =
  | { ok: true; id: string }
  | { ok: false; error: string };

export async function createListing(input: CreateListingInput): Promise<Result> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const t = await getTranslations("listingsNew.errors");
  const tCommon = await getTranslations("common.errors");
  if (!user) return { ok: false, error: tCommon("reauth") };

  const verified = await requirePhoneVerified(user.id);
  if (!verified) return { ok: false, error: t("verifyPhone") };

  const title = input.title.trim();
  const description = input.description.trim();
  const locationArea = input.locationArea.trim();
  const locationExact = input.locationExact.trim();
  const pricePerDay = Number(input.pricePerDay);
  const minRentalDays = Number(input.minRentalDays || "1");
  const depositAmount = Number(input.depositAmount || "0");

  if (!title) return { ok: false, error: t("missingTitle") };
  if (!description) return { ok: false, error: t("missingDescription") };
  if (!locationArea) return { ok: false, error: t("missingArea") };
  if (!Number.isFinite(pricePerDay) || pricePerDay <= 0) {
    return { ok: false, error: t("invalidPrice") };
  }
  if (!Number.isFinite(minRentalDays) || minRentalDays < 1) {
    return { ok: false, error: t("invalidMinDays") };
  }
  if (!Number.isFinite(depositAmount) || depositAmount < 0) {
    return { ok: false, error: t("invalidDeposit") };
  }

  const db = getDb();
  const [category] = await db
    .select({ schemaDefinition: categories.schemaDefinition })
    .from(categories)
    .where(eq(categories.id, input.categoryId))
    .limit(1);
  if (!category) return { ok: false, error: t("invalidCategory") };

  const schema = category.schemaDefinition as CategorySchemaDefinition;
  const attributes: Record<string, string | number | boolean> = {};
  try {
    for (const field of schema.fields) {
      const value = coerceAttribute(field, input.attributes[field.key]);
      if (value !== undefined) attributes[field.key] = value;
    }
  } catch (error) {
    return { ok: false, error: (error as Error).message };
  }

  const [settingsRow] = await db.select().from(settings).where(eq(settings.id, 1)).limit(1);
  const status = settingsRow?.listingModerationEnabled ? "draft" : "published";

  const [inserted] = await db
    .insert(listings)
    .values({
      ownerId: user.id,
      categoryId: input.categoryId,
      title,
      description,
      photos: input.photos,
      pricePerDay: pricePerDay.toFixed(2),
      minRentalDays,
      depositAmount: depositAmount.toFixed(2),
      locationArea,
      locationExact: locationExact || null,
      attributes,
      status,
    })
    .returning({ id: listings.id });

  return { ok: true, id: inserted.id };
}

import { config } from "dotenv";
import { eq } from "drizzle-orm";

config({ path: ".env.local" });
import { getDb } from "@/lib/db";
import { categories, settings } from "@/lib/schema";

// Idempotent: run as many times as you like, inserts each row only once.
async function main() {
  const db = getDb();

  const categorySeeds = [
    {
      nameHe: "אופנה ושמלות ערב",
      nameEn: "Fashion / Evening Wear",
      schemaDefinition: {
        icon: "shirt",
        fields: [
          { key: "size", icon: "ruler", label: "Size", type: "string", required: true, depositRequired: false },
          { key: "color", icon: "palette", label: "Color", type: "string", required: true, depositRequired: false },
          { key: "brand", icon: "tag", label: "Brand", type: "string", required: false, depositRequired: false },
          {
            key: "condition", icon: "sparkles",
            label: "Condition",
            type: "enum",
            options: ["new", "like_new", "good", "worn"],
            required: true,
            depositRequired: false,
          },
          {
            key: "occasion_type", icon: "party",
            label: "Occasion type",
            type: "enum",
            options: ["wedding", "party", "formal", "photoshoot", "other"],
            required: false,
            depositRequired: false,
          },
          { key: "dry_clean_only", icon: "shirt", label: "Dry clean only", type: "boolean", required: false, depositRequired: true },
        ],
      },
    },
    {
      nameHe: "ציוד לאירועים",
      nameEn: "Event Equipment",
      schemaDefinition: {
        icon: "speaker",
        fields: [
          {
            key: "equipment_type", icon: "speaker",
            label: "Equipment type",
            type: "enum",
            options: ["sound_system", "lighting", "tables_chairs", "tent", "generator", "other"],
            required: true,
            depositRequired: false,
          },
          { key: "quantity", icon: "hash", label: "Quantity / capacity", type: "number", required: true, depositRequired: false },
          {
            key: "power_requirements", icon: "plug",
            label: "Power requirements",
            type: "string",
            required: false,
            depositRequired: false,
          },
          {
            key: "setup_required", icon: "wrench",
            label: "Setup required",
            type: "boolean",
            required: true,
            depositRequired: false,
          },
          { key: "fragile", icon: "wine", label: "Fragile", type: "boolean", required: false, depositRequired: true },
        ],
      },
    },
  ];

  for (const seed of categorySeeds) {
    const existing = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.nameEn, seed.nameEn));
    if (existing.length === 0) {
      await db.insert(categories).values(seed);
      console.log(`Inserted category: ${seed.nameEn}`);
    } else {
      console.log(`Category already exists, skipping: ${seed.nameEn}`);
    }
  }

  const existingSettings = await db.select().from(settings).where(eq(settings.id, 1));
  if (existingSettings.length === 0) {
    await db.insert(settings).values({ id: 1 });
    console.log("Inserted settings row");
  } else {
    console.log("Settings row already exists, skipping");
  }

  const allCategories = await db.select().from(categories);
  const allSettings = await db.select().from(settings);
  console.log("categories:", JSON.stringify(allCategories, null, 2));
  console.log("settings:", JSON.stringify(allSettings, null, 2));
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

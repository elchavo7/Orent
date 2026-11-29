// Shape of `categories.schema_definition` (JSONB) — see src/scripts/seed.ts
// for the seeded rows. Shared between the listing form (renders fields from
// this) and the create-listing server action (validates against this).
export type CategoryFieldType = "string" | "number" | "boolean" | "enum";

export type CategoryField = {
  key: string;
  label: string;
  type: CategoryFieldType;
  required: boolean;
  depositRequired?: boolean;
  options?: string[];
  /** Optional display icon name — must be a key of ICONS in src/lib/icons.ts. */
  icon?: string;
};

export type CategorySchemaDefinition = {
  fields: CategoryField[];
  /** Optional display icon for the category itself (tabs, search, cards). */
  icon?: string;
};

// Validates `raw` (always a string or boolean from form inputs) against a
// category field definition and returns the coerced JSONB-ready value, or
// throws a user-facing error string. Authoritative validation for listing
// attributes lives here — the client form only adds `required`/`type` hints
// for UX. Pure/sync so it's usable from both the "use server" create-listing
// action and plain scripts/tests.
export function coerceAttribute(
  field: CategoryField,
  raw: string | boolean | undefined,
): string | number | boolean | undefined {
  const isEmpty = raw === undefined || raw === "";

  if (field.type === "boolean") {
    return Boolean(raw);
  }

  if (isEmpty) {
    if (field.required) throw new Error(`שדה חובה חסר: ${field.label}`);
    return undefined;
  }

  if (field.type === "number") {
    const n = Number(raw);
    if (Number.isNaN(n)) throw new Error(`ערך לא תקין עבור: ${field.label}`);
    return n;
  }

  if (field.type === "enum") {
    const value = String(raw);
    if (!field.options?.includes(value)) {
      throw new Error(`ערך לא תקין עבור: ${field.label}`);
    }
    return value;
  }

  // "string"
  return String(raw).trim();
}

"use client";

import { Loader2, Upload } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label, Select, Textarea } from "@/components/ui/input";
import type { CategorySchemaDefinition } from "@/lib/categories";
import { createClient } from "@/lib/supabase/client";
import { createListing } from "./actions";

type Category = {
  id: number;
  nameHe: string;
  nameEn: string;
  schemaDefinition: CategorySchemaDefinition;
};

export function ListingForm({ categories }: { categories: Category[] }) {
  const t = useTranslations("listingsNew");
  const tCommon = useTranslations("common.errors");
  const locale = useLocale();
  const categoryName = (c: Category) => (locale === "en" ? c.nameEn : c.nameHe);
  const router = useRouter();
  const [categoryId, setCategoryId] = useState<number>(categories[0]?.id ?? 0);
  const [attributes, setAttributes] = useState<Record<string, string | boolean>>({});
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedCategory = categories.find((c) => c.id === categoryId);

  async function handlePhotoSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setUploading(true);
    setError(null);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setUploading(false);
      setError(tCommon("reauth"));
      return;
    }

    const uploadedUrls: string[] = [];
    for (const file of files) {
      const ext = file.name.split(".").pop() ?? "jpg";
      const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("listing-photos")
        .upload(path, file);
      if (uploadError) {
        setError(uploadError.message);
        continue;
      }
      const { data } = supabase.storage.from("listing-photos").getPublicUrl(path);
      uploadedUrls.push(data.publicUrl);
    }

    setPhotos((prev) => [...prev, ...uploadedUrls]);
    setUploading(false);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const result = await createListing({
      categoryId,
      title: String(formData.get("title") ?? ""),
      description: String(formData.get("description") ?? ""),
      pricePerDay: String(formData.get("pricePerDay") ?? ""),
      minRentalDays: String(formData.get("minRentalDays") ?? "1"),
      depositAmount: String(formData.get("depositAmount") ?? "0"),
      locationArea: String(formData.get("locationArea") ?? ""),
      locationExact: String(formData.get("locationExact") ?? ""),
      photos,
      attributes,
    });

    setSubmitting(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.push(`/listings/${result.id}`);
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full max-w-md flex-col gap-6">
      <fieldset className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4">
        <legend className="mb-1 px-1 text-sm font-semibold text-foreground">
          {t("sections.details")}
        </legend>

        <div className="flex flex-col gap-1">
          <Label htmlFor="title">{t("fields.title")}</Label>
          <Input id="title" name="title" required />
        </div>

        <div className="flex flex-col gap-1">
          <Label htmlFor="description">{t("fields.description")}</Label>
          <Textarea id="description" name="description" required rows={4} />
        </div>

        <div className="flex flex-col gap-1">
          <Label htmlFor="categoryId">{t("fields.category")}</Label>
          <Select
            id="categoryId"
            value={categoryId}
            onChange={(e) => {
              setCategoryId(Number(e.target.value));
              setAttributes({});
            }}
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {categoryName(c)}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex flex-col gap-1">
          <Label htmlFor="pricePerDay">{t("fields.pricePerDay")}</Label>
          <Input
            id="pricePerDay"
            name="pricePerDay"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            className="tabular-nums"
            required
          />
        </div>

        <div className="flex flex-col gap-1">
          <Label htmlFor="minRentalDays">{t("fields.minRentalDays")}</Label>
          <Input
            id="minRentalDays"
            name="minRentalDays"
            type="number"
            min="1"
            defaultValue={1}
            className="tabular-nums"
            required
          />
        </div>

        <div className="flex flex-col gap-1">
          <Label htmlFor="depositAmount">{t("fields.depositAmount")}</Label>
          <Input
            id="depositAmount"
            name="depositAmount"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            defaultValue={0}
            className="tabular-nums"
          />
        </div>

        <div className="flex flex-col gap-1">
          <Label htmlFor="locationArea">{t("fields.locationArea")}</Label>
          <Input id="locationArea" name="locationArea" required />
        </div>

        <div className="flex flex-col gap-1">
          <Label htmlFor="locationExact">{t("fields.locationExact")}</Label>
          <Input id="locationExact" name="locationExact" />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex flex-col items-start gap-3 rounded-md border border-dashed border-border bg-surface-muted p-4">
            <label
              htmlFor="photos"
              className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-accent hover:underline"
            >
              <Upload className="h-4 w-4" strokeWidth={1.5} />
              {t("fields.photos")}
            </label>
            <input
              id="photos"
              type="file"
              accept="image/*"
              multiple
              onChange={handlePhotoSelect}
              className="sr-only"
            />
            {uploading && (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
                {t("uploadingPhotos")}
              </p>
            )}
            {photos.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {photos.map((url) => (
                  // eslint-disable-next-line @next/next/no-img-element -- public storage URL, not an optimizable static asset
                  <img
                    key={url}
                    src={url}
                    alt=""
                    className="h-16 w-16 rounded-md border border-border object-cover"
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </fieldset>

      {selectedCategory && selectedCategory.schemaDefinition.fields.length > 0 && (
        <fieldset className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4">
          <legend className="mb-1 px-1 text-sm font-semibold text-foreground">
            {t("sections.categoryFields")}
          </legend>

          {selectedCategory.schemaDefinition.fields.map((field) =>
            field.type === "boolean" ? (
              <label key={field.key} className="flex items-center gap-2 text-sm font-medium text-foreground">
                <input
                  type="checkbox"
                  checked={Boolean(attributes[field.key])}
                  onChange={(e) =>
                    setAttributes((prev) => ({ ...prev, [field.key]: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-border accent-accent"
                />
                {field.label}
              </label>
            ) : (
              <div key={field.key} className="flex flex-col gap-1">
                <Label htmlFor={`attr-${field.key}`}>
                  {field.label}
                  {field.required ? " *" : ""}
                </Label>
                {field.type === "enum" ? (
                  <Select
                    id={`attr-${field.key}`}
                    required={field.required}
                    value={(attributes[field.key] as string) ?? ""}
                    onChange={(e) =>
                      setAttributes((prev) => ({ ...prev, [field.key]: e.target.value }))
                    }
                  >
                    <option value="" disabled>
                      {t("selectPlaceholder")}
                    </option>
                    {field.options?.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </Select>
                ) : (
                  <Input
                    id={`attr-${field.key}`}
                    type={field.type === "number" ? "number" : "text"}
                    inputMode={field.type === "number" ? "decimal" : undefined}
                    required={field.required}
                    value={(attributes[field.key] as string) ?? ""}
                    onChange={(e) =>
                      setAttributes((prev) => ({ ...prev, [field.key]: e.target.value }))
                    }
                  />
                )}
              </div>
            ),
          )}
        </fieldset>
      )}

      <FieldError>{error}</FieldError>
      <Button type="submit" disabled={submitting || uploading}>
        {submitting && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />}
        {t("submit")}
      </Button>
    </form>
  );
}

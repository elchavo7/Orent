"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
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
    <form onSubmit={handleSubmit} className="flex w-full max-w-md flex-col gap-4">
      <label className="flex flex-col gap-1">
        {t("fields.title")}
        <input
          name="title"
          required
          className="rounded border border-zinc-300 px-3 py-2 dark:border-zinc-700"
        />
      </label>

      <label className="flex flex-col gap-1">
        {t("fields.description")}
        <textarea
          name="description"
          required
          rows={4}
          className="rounded border border-zinc-300 px-3 py-2 dark:border-zinc-700"
        />
      </label>

      <label className="flex flex-col gap-1">
        {t("fields.category")}
        <select
          value={categoryId}
          onChange={(e) => {
            setCategoryId(Number(e.target.value));
            setAttributes({});
          }}
          className="rounded border border-zinc-300 px-3 py-2 dark:border-zinc-700"
        >
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {categoryName(c)}
            </option>
          ))}
        </select>
      </label>

      {selectedCategory?.schemaDefinition.fields.map((field) => (
        <label key={field.key} className="flex flex-col gap-1">
          {field.label}
          {field.required ? " *" : ""}
          {field.type === "enum" ? (
            <select
              required={field.required}
              value={(attributes[field.key] as string) ?? ""}
              onChange={(e) =>
                setAttributes((prev) => ({ ...prev, [field.key]: e.target.value }))
              }
              className="rounded border border-zinc-300 px-3 py-2 dark:border-zinc-700"
            >
              <option value="" disabled>
                {t("selectPlaceholder")}
              </option>
              {field.options?.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          ) : field.type === "boolean" ? (
            <input
              type="checkbox"
              checked={Boolean(attributes[field.key])}
              onChange={(e) =>
                setAttributes((prev) => ({ ...prev, [field.key]: e.target.checked }))
              }
            />
          ) : (
            <input
              type={field.type === "number" ? "number" : "text"}
              required={field.required}
              value={(attributes[field.key] as string) ?? ""}
              onChange={(e) =>
                setAttributes((prev) => ({ ...prev, [field.key]: e.target.value }))
              }
              className="rounded border border-zinc-300 px-3 py-2 dark:border-zinc-700"
            />
          )}
        </label>
      ))}

      <label className="flex flex-col gap-1">
        {t("fields.pricePerDay")}
        <input
          name="pricePerDay"
          type="number"
          min="0"
          step="0.01"
          required
          className="rounded border border-zinc-300 px-3 py-2 dark:border-zinc-700"
        />
      </label>

      <label className="flex flex-col gap-1">
        {t("fields.minRentalDays")}
        <input
          name="minRentalDays"
          type="number"
          min="1"
          defaultValue={1}
          required
          className="rounded border border-zinc-300 px-3 py-2 dark:border-zinc-700"
        />
      </label>

      <label className="flex flex-col gap-1">
        {t("fields.depositAmount")}
        <input
          name="depositAmount"
          type="number"
          min="0"
          step="0.01"
          defaultValue={0}
          className="rounded border border-zinc-300 px-3 py-2 dark:border-zinc-700"
        />
      </label>

      <label className="flex flex-col gap-1">
        {t("fields.locationArea")}
        <input
          name="locationArea"
          required
          className="rounded border border-zinc-300 px-3 py-2 dark:border-zinc-700"
        />
      </label>

      <label className="flex flex-col gap-1">
        {t("fields.locationExact")}
        <input
          name="locationExact"
          className="rounded border border-zinc-300 px-3 py-2 dark:border-zinc-700"
        />
      </label>

      <label className="flex flex-col gap-1">
        {t("fields.photos")}
        <input type="file" accept="image/*" multiple onChange={handlePhotoSelect} />
      </label>
      {uploading && <p className="text-sm text-zinc-600 dark:text-zinc-400">{t("uploadingPhotos")}</p>}
      {photos.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {photos.map((url) => (
            // eslint-disable-next-line @next/next/no-img-element -- public storage URL, not an optimizable static asset
            <img key={url} src={url} alt="" className="h-16 w-16 rounded object-cover" />
          ))}
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={submitting || uploading}
        className="rounded bg-zinc-900 px-3 py-2 text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {t("submit")}
      </button>
    </form>
  );
}

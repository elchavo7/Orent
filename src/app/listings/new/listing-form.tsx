"use client";

import { ImagePlus, Loader2, Lock, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { forwardRef, useState } from "react";
import type { InputHTMLAttributes, ReactNode } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FileDrop } from "@/components/ui/file-drop";
import { Input, Select, Textarea } from "@/components/ui/input";
import type { CategoryField, CategorySchemaDefinition } from "@/lib/categories";
import { createClient } from "@/lib/supabase/client";
import { createListing } from "./actions";

type Category = {
  id: number;
  nameHe: string;
  nameEn: string;
  schemaDefinition: CategorySchemaDefinition;
};

type Errors = Record<string, string>;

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
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Errors>({});

  const selectedCategory = categories.find((c) => c.id === categoryId);
  const attrFields = selectedCategory?.schemaDefinition.fields ?? [];
  const errorCount = Object.keys(fieldErrors).length;

  function clearFieldError(key: string) {
    setFieldErrors((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  async function handlePhotoFiles(files: File[]) {
    if (files.length === 0) return;
    setUploading(true);
    setPhotoError(null);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setUploading(false);
      setPhotoError(tCommon("reauth"));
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
        setPhotoError(uploadError.message);
        continue;
      }
      const { data } = supabase.storage.from("listing-photos").getPublicUrl(path);
      uploadedUrls.push(data.publicUrl);
    }

    setPhotos((prev) => [...prev, ...uploadedUrls]);
    setUploading(false);
  }

  // Client-side mirror of createListing's checks, only so problems show next
  // to the right field before a round-trip. The server action stays the
  // authority and its error (if any) is shown in the action bar.
  function validate(formData: FormData): Errors {
    const errors: Errors = {};
    const str = (key: string) => String(formData.get(key) ?? "").trim();
    if (!str("title")) errors.title = t("errors.missingTitle");
    if (!str("description")) errors.description = t("errors.missingDescription");
    const price = Number(str("pricePerDay"));
    if (!str("pricePerDay") || !Number.isFinite(price) || price <= 0) {
      errors.pricePerDay = t("errors.invalidPrice");
    }
    const minDays = Number(str("minRentalDays") || "1");
    if (!Number.isInteger(minDays) || minDays < 1) errors.minRentalDays = t("errors.invalidMinDays");
    const deposit = Number(str("depositAmount") || "0");
    if (!Number.isFinite(deposit) || deposit < 0) errors.depositAmount = t("errors.invalidDeposit");
    if (!str("locationArea")) errors.locationArea = t("errors.missingArea");

    for (const field of attrFields) {
      if (field.type === "boolean") continue;
      const raw = attributes[field.key];
      const empty = raw === undefined || raw === "";
      if (empty) {
        if (field.required) errors[`attr-${field.key}`] = t("errors.requiredField");
      } else if (field.type === "number" && Number.isNaN(Number(raw))) {
        errors[`attr-${field.key}`] = t("errors.invalidNumber");
      }
    }
    return errors;
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = e.currentTarget;
    const formData = new FormData(form);

    const errors = validate(formData);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      // Visual order, so focus lands on the top-most problem.
      const order = [
        "title",
        "description",
        ...attrFields.map((f) => `attr-${f.key}`),
        "pricePerDay",
        "minRentalDays",
        "depositAmount",
        "locationArea",
      ];
      const first = order.find((k) => k in errors);
      if (first) document.getElementById(first)?.focus();
      return;
    }

    setSubmitting(true);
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

    if (!result.ok) {
      setSubmitting(false);
      setError(result.error);
      return;
    }
    // Stay in the pending state through the navigation.
    router.push(`/listings/${result.id}`);
  }

  const optional = (label: string) => (
    <>
      {label} <span className="font-normal text-muted-foreground">{t("optional")}</span>
    </>
  );

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-busy={submitting}
      onChange={(e) => {
        const target = e.target as HTMLElement;
        if (target.id) clearFieldError(target.id);
      }}
      className="flex flex-col"
    >
      {/* 1 — Category first: it decides which detail fields exist. */}
      <FormSection title={t("sections.category")} description={t("sections.categoryHint")} first>
        <fieldset>
          <legend className="sr-only">{t("fields.category")}</legend>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {categories.map((c) => (
              <label
                key={c.id}
                className="flex min-h-14 cursor-pointer items-center rounded-xl border border-border-strong bg-surface px-4 py-3 text-base font-medium text-foreground transition-[border-color,background-color,box-shadow] duration-150 ease-out hover:border-foreground has-[:checked]:border-foreground has-[:checked]:bg-surface-muted has-[:checked]:ring-1 has-[:checked]:ring-foreground has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-foreground"
              >
                <input
                  type="radio"
                  name="categoryId"
                  value={c.id}
                  checked={categoryId === c.id}
                  onChange={() => {
                    setCategoryId(c.id);
                    setAttributes({});
                    setFieldErrors((prev) =>
                      Object.fromEntries(Object.entries(prev).filter(([k]) => !k.startsWith("attr-"))),
                    );
                  }}
                  className="sr-only"
                />
                {categoryName(c)}
              </label>
            ))}
          </div>
        </fieldset>
      </FormSection>

      {/* 2 — Basics + the category's own fields. */}
      <FormSection title={t("sections.basics")}>
        <Field label={t("fields.title")} htmlFor="title" hint={t("helpers.title")} error={fieldErrors.title}>
          <Input name="title" required autoComplete="off" />
        </Field>
        <Field label={t("fields.description")} htmlFor="description" hint={t("helpers.description")} error={fieldErrors.description}>
          <Textarea name="description" required rows={5} />
        </Field>

        {attrFields.length > 0 && (
          <div className="flex flex-col gap-5 rounded-xl bg-surface-muted p-4 sm:p-5">
            <p className="text-sm font-semibold text-foreground">
              {t("sections.categoryFields")}
              {selectedCategory && (
                <span className="font-normal text-muted-foreground"> · {categoryName(selectedCategory)}</span>
              )}
            </p>
            {attrFields.map((field) => (
              <DynamicField
                key={`${categoryId}-${field.key}`}
                field={field}
                value={attributes[field.key]}
                error={fieldErrors[`attr-${field.key}`]}
                placeholder={t("selectPlaceholder")}
                optionalLabel={t("optional")}
                onChange={(value) => {
                  setAttributes((prev) => ({ ...prev, [field.key]: value }));
                  clearFieldError(`attr-${field.key}`);
                }}
              />
            ))}
          </div>
        )}
      </FormSection>

      {/* 3 — Photos: upload as before; remove only drops the URL client-side. */}
      <FormSection
        title={t("sections.photos")}
        description={t("helpers.photos")}
        aside={
          photos.length > 0 ? (
            <span className="text-sm text-muted-foreground tabular-nums">
              {t("photoCount", { count: photos.length })}
            </span>
          ) : undefined
        }
      >
        {photos.length > 0 || uploading ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {photos.map((url, i) => (
              <li key={url} className="group relative aspect-square overflow-hidden rounded-xl bg-surface-muted">
                {/* eslint-disable-next-line @next/next/no-img-element -- public storage URL, not an optimizable static asset */}
                <img src={url} alt={t("photoAlt", { n: i + 1 })} className="size-full object-cover" />
                {i === 0 && (
                  <span className="absolute start-2 top-2 rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-foreground shadow-card">
                    {t("photosCover")}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setPhotos((prev) => prev.filter((p) => p !== url))}
                  aria-label={t("removePhoto", { n: i + 1 })}
                  disabled={submitting}
                  className="absolute end-2 top-2 flex size-8 items-center justify-center rounded-full bg-surface/95 text-foreground shadow-card transition-transform duration-150 ease-out hover:scale-105 active:scale-95 disabled:opacity-50"
                >
                  <X className="size-4" strokeWidth={2} aria-hidden />
                </button>
              </li>
            ))}
            {uploading && (
              <li
                className="flex aspect-square flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border-strong text-sm text-muted-foreground"
                role="status"
              >
                <Loader2 className="size-6 animate-spin" strokeWidth={1.5} aria-hidden />
                {t("uploadingPhotos")}
              </li>
            )}
            {!uploading && (
              <li className="aspect-square">
                <FileDrop
                  id="photos"
                  accept="image/*"
                  multiple
                  compact
                  icon={ImagePlus}
                  title={t("addPhotos")}
                  onFiles={handlePhotoFiles}
                  disabled={submitting}
                  className="size-full"
                />
              </li>
            )}
          </ul>
        ) : (
          <FileDrop
            id="photos"
            accept="image/*"
            multiple
            icon={ImagePlus}
            title={t("fields.photos")}
            hint={t("helpers.photosDrop")}
            onFiles={handlePhotoFiles}
            disabled={submitting}
          />
        )}
        {photoError && <Alert tone="danger">{photoError}</Alert>}
      </FormSection>

      {/* 4 — Pricing */}
      <FormSection title={t("sections.pricing")}>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t("fields.pricePerDayShort")} htmlFor="pricePerDay" error={fieldErrors.pricePerDay}>
            <PrefixInput
              prefix={t("currencyPrefix")}
              name="pricePerDay"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              required
            />
          </Field>
          <Field label={t("fields.minRentalDays")} htmlFor="minRentalDays" error={fieldErrors.minRentalDays}>
            <Input
              name="minRentalDays"
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              defaultValue={1}
              className="tabular-nums"
              required
            />
          </Field>
        </div>
        <Field
          label={optional(t("fields.depositAmountShort"))}
          htmlFor="depositAmount"
          hint={t("helpers.deposit")}
          error={fieldErrors.depositAmount}
        >
          <PrefixInput
            prefix={t("currencyPrefix")}
            name="depositAmount"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            defaultValue={0}
          />
        </Field>
      </FormSection>

      {/* 5 — Location: public area vs. private exact address. */}
      <FormSection title={t("sections.location")}>
        <Field
          label={t("fields.locationAreaShort")}
          htmlFor="locationArea"
          hint={t("helpers.area")}
          error={fieldErrors.locationArea}
        >
          <Input name="locationArea" required autoComplete="address-level2" />
        </Field>
        <Field
          label={optional(t("fields.locationExactShort"))}
          htmlFor="locationExact"
          hint={
            <span className="flex items-start gap-1.5">
              <Lock className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.75} aria-hidden />
              {t("helpers.exact")}
            </span>
          }
        >
          <Input name="locationExact" autoComplete="street-address" />
        </Field>
      </FormSection>

      {/* Sticky action bar: error summary at start, publish at end. */}
      <div className="sticky bottom-0 z-10 -mx-6 mt-2 border-t border-border bg-background px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:-mx-10 md:px-10">
        <div className="flex flex-col gap-3">
          {error && <Alert tone="danger">{error}</Alert>}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="min-h-5 text-sm" aria-live="polite">
              {errorCount > 0 ? (
                <span className="text-danger">{t("errorSummary", { count: errorCount })}</span>
              ) : uploading ? (
                <span className="text-muted-foreground">{t("waitForUpload")}</span>
              ) : null}
            </p>
            <Button
              type="submit"
              size="lg"
              className="w-full sm:w-auto sm:min-w-44"
              disabled={submitting || uploading}
            >
              {submitting && <Loader2 className="size-5 animate-spin" strokeWidth={1.5} aria-hidden />}
              {t("submit")}
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}

function FormSection({
  title,
  description,
  aside,
  first = false,
  children,
}: {
  title: string;
  description?: string;
  aside?: ReactNode;
  first?: boolean;
  children: ReactNode;
}) {
  return (
    <section className={`flex flex-col gap-6 py-8 ${first ? "pt-2" : "border-t border-border"}`}>
      <div className="flex items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold text-foreground sm:text-[1.375rem]">{title}</h2>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

// Input with a fixed leading adornment (₪). Field injects id/aria props,
// which pass straight through to the real <input>.
const PrefixInput = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & { prefix: string }
>(({ prefix, className, ...props }, ref) => (
  <div className="relative">
    <span
      className="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-3.5 text-base text-muted-foreground"
      aria-hidden
    >
      {prefix}
    </span>
    <Input ref={ref} className={`ps-9 tabular-nums ${className ?? ""}`} {...props} />
  </div>
));
PrefixInput.displayName = "PrefixInput";

function DynamicField({
  field,
  value,
  error,
  placeholder,
  optionalLabel,
  onChange,
}: {
  field: CategoryField;
  value: string | boolean | undefined;
  error?: string;
  placeholder: string;
  optionalLabel: string;
  onChange: (value: string | boolean) => void;
}) {
  const id = `attr-${field.key}`;

  if (field.type === "boolean") {
    return (
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-base text-foreground">
        <input
          type="checkbox"
          checked={Boolean(value)}
          onChange={(e) => onChange(e.target.checked)}
          className="size-5 cursor-pointer rounded border-border-strong accent-accent"
        />
        {field.label}
      </label>
    );
  }

  const label = field.required ? (
    field.label
  ) : (
    <>
      {field.label} <span className="font-normal text-muted-foreground">{optionalLabel}</span>
    </>
  );

  return (
    <Field label={label} htmlFor={id} error={error}>
      {field.type === "enum" ? (
        <Select required={field.required} value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)}>
          <option value="" disabled={field.required}>
            {placeholder}
          </option>
          {field.options?.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </Select>
      ) : (
        <Input
          type={field.type === "number" ? "number" : "text"}
          inputMode={field.type === "number" ? "decimal" : undefined}
          className={field.type === "number" ? "tabular-nums" : undefined}
          required={field.required}
          value={(value as string) ?? ""}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </Field>
  );
}

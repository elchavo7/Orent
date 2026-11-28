"use client";

import { SlidersHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";
import Form from "next/form";
import Link from "next/link";
import { useState } from "react";
import { Button, buttonClassName } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export type FilterValues = {
  category: string;
  area: string;
  priceMin: string;
  priceMax: string;
  startDate: string;
  endDate: string;
};

const FORM_ID = "listing-filters-form";

// "Filters" pill → dialog (bottom sheet on mobile, centered on desktop, like
// Airbnb's filter modal) holding the secondary browse filters. Same GET form
// to /listings with the same param names the page has always read; the
// chosen category rides along as a hidden input.
export function ListingFilters({
  values,
  activeCount,
  clearHref,
}: {
  values: FilterValues;
  activeCount: number;
  /** /listings with only the category kept. */
  clearHref: string;
}) {
  const t = useTranslations("listingsBrowse");
  const tCommon = useTranslations("common");
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-border bg-surface px-4 text-sm font-medium text-foreground transition-[border-color,box-shadow] duration-200 hover:border-foreground"
      >
        <SlidersHorizontal size={16} strokeWidth={1.75} aria-hidden />
        {t("filtersButton")}
        {activeCount > 0 && (
          <span className="flex size-5 items-center justify-center rounded-full bg-foreground text-xs font-semibold tabular-nums text-background">
            {activeCount}
            <span className="sr-only"> {t("activeFiltersLabel")}</span>
          </span>
        )}
      </button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t("filtersTitle")}
        closeLabel={tCommon("close")}
        footer={
          <>
            <Link
              href={clearHref}
              onClick={() => setOpen(false)}
              className={buttonClassName("link", "text-sm font-semibold")}
            >
              {t("clearFilters")}
            </Link>
            <Button type="submit" form={FORM_ID} size="lg">
              {t("showResults")}
            </Button>
          </>
        }
      >
        <Form
          id={FORM_ID}
          action="/listings"
          onSubmit={() => setOpen(false)}
          className="flex flex-col gap-8"
        >
          {values.category && (
            <input type="hidden" name="category" value={values.category} />
          )}

          <Field label={t("filters.area")} htmlFor="filter-area">
            <Input
              name="area"
              defaultValue={values.area}
              autoComplete="address-level2"
            />
          </Field>

          <fieldset className="flex flex-col gap-3">
            <legend className="mb-3 text-base font-semibold text-foreground">
              {t("priceHeading")}
            </legend>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t("filters.priceMin")} htmlFor="filter-price-min">
                <Input
                  name="priceMin"
                  type="number"
                  min="0"
                  inputMode="decimal"
                  dir="ltr"
                  className="text-start"
                  defaultValue={values.priceMin}
                />
              </Field>
              <Field label={t("filters.priceMax")} htmlFor="filter-price-max">
                <Input
                  name="priceMax"
                  type="number"
                  min="0"
                  inputMode="decimal"
                  dir="ltr"
                  className="text-start"
                  defaultValue={values.priceMax}
                />
              </Field>
            </div>
          </fieldset>

          <fieldset className="flex flex-col gap-3">
            <legend className="mb-3 text-base font-semibold text-foreground">
              {t("datesHeading")}
            </legend>
            <div className="grid gap-3 min-[400px]:grid-cols-2">
              <Field label={t("filters.startDate")} htmlFor="filter-start-date">
                <Input
                  name="startDate"
                  type="date"
                  title={t("filters.availabilityTitle")}
                  defaultValue={values.startDate}
                />
              </Field>
              <Field label={t("filters.endDate")} htmlFor="filter-end-date">
                <Input
                  name="endDate"
                  type="date"
                  title={t("filters.availabilityTitle")}
                  defaultValue={values.endDate}
                />
              </Field>
            </div>
            <p className="text-sm text-muted-foreground">
              {t("availabilityNote")}
            </p>
          </fieldset>
        </Form>
      </Dialog>
    </>
  );
}

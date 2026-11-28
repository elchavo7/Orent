"use client";

import { clsx } from "clsx";
import { Search } from "lucide-react";
import { useTranslations } from "next-intl";
import Form from "next/form";
import { usePathname, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";

export type SearchCategory = { id: number; name: string };

// Only discovery pages carry the search; elsewhere the header stays quiet.
const SEARCH_PATHS = new Set(["/", "/listings"]);

// Header search: a real GET form to /listings with the same params the
// browse page has always read (category, area, startDate, endDate). Price
// filters set on the browse page ride along as hidden inputs so a new search
// doesn't silently drop them. Dates are carried but — as the browse page
// says — don't filter yet; their title explains that.
//
// Desktop (lg+): Airbnb-style segmented pill. Below lg: one full-width pill
// that opens the same fields in a bottom sheet.
export function SearchPill({ categories }: { categories: SearchCategory[] }) {
  const pathname = usePathname();
  const params = useSearchParams();
  if (!SEARCH_PATHS.has(pathname)) return null;
  // Remount on URL change so uncontrolled fields show the current search.
  const key = params.toString();
  return (
    <>
      <DesktopPill key={`d${key}`} categories={categories} params={params} />
      <MobilePill key={`m${key}`} categories={categories} params={params} />
    </>
  );
}

type PillProps = { categories: SearchCategory[]; params: URLSearchParams };

function value(params: URLSearchParams, name: string) {
  return params.get(name) ?? "";
}

function CarriedPriceInputs({ params }: { params: URLSearchParams }) {
  return (
    <>
      {["priceMin", "priceMax"].map((name) =>
        params.get(name) ? (
          <input
            key={name}
            type="hidden"
            name={name}
            value={value(params, name)}
          />
        ) : null,
      )}
    </>
  );
}

const segmentInput =
  "w-full min-w-0 truncate border-0 bg-transparent p-0 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:outline-none!";

function Segment({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label
      className={clsx(
        "flex h-full cursor-pointer flex-col justify-center gap-0.5 rounded-full px-5 transition-colors duration-150 hover:bg-surface-muted focus-within:bg-surface-muted has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-foreground",
        className,
      )}
    >
      <span className="text-xs font-semibold text-foreground">{label}</span>
      {children}
    </label>
  );
}

function SegmentDivider({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={clsx("h-7 w-px shrink-0 bg-border", className)}
    />
  );
}

// Native date inputs render a raw "mm/dd/yyyy" mask when empty, which reads
// as broken inside the pill. Show a quiet placeholder until the segment is
// focused, then switch to the native picker. Value/semantics are unchanged.
function DateSegmentInput({
  name,
  defaultValue,
  placeholder,
}: {
  name: string;
  defaultValue: string;
  placeholder: string;
}) {
  const [asDate, setAsDate] = useState(Boolean(defaultValue));
  return (
    <input
      type={asDate ? "date" : "text"}
      name={name}
      defaultValue={defaultValue}
      placeholder={placeholder}
      onFocus={(e) => {
        if (asDate) return;
        setAsDate(true);
        const input = e.currentTarget;
        requestAnimationFrame(() => {
          try {
            input.showPicker?.();
          } catch {
            // showPicker needs a user gesture in some browsers; typing still works.
          }
        });
      }}
      onBlur={(e) => {
        if (!e.currentTarget.value) setAsDate(false);
      }}
      className={segmentInput}
    />
  );
}

function DesktopPill({ categories, params }: PillProps) {
  const t = useTranslations("nav.search");
  return (
    <Form
      action="/listings"
      role="search"
      aria-label={t("label")}
      className="hidden h-14 items-center rounded-full border border-border bg-surface p-1.5 shadow-float lg:flex"
    >
      <Segment label={t("categoryLabel")} className="w-44">
        <select
          name="category"
          defaultValue={value(params, "category")}
          className={clsx(segmentInput, "-ms-1 cursor-pointer appearance-none")}
        >
          <option value="">{t("anyCategory")}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </Segment>
      <SegmentDivider />
      <Segment label={t("areaLabel")} className="w-48">
        <input
          name="area"
          defaultValue={value(params, "area")}
          placeholder={t("areaPlaceholder")}
          autoComplete="address-level2"
          className={segmentInput}
        />
      </Segment>
      <SegmentDivider className="hidden xl:block" />
      <div
        className="hidden h-full items-center gap-4 rounded-full px-5 transition-colors duration-150 hover:bg-surface-muted focus-within:bg-surface-muted has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-foreground xl:flex"
        title={t("datesNote")}
      >
        <label className="flex w-28 flex-col gap-0.5">
          <span className="text-xs font-semibold text-foreground">
            {t("startDate")}
          </span>
          <DateSegmentInput
            name="startDate"
            defaultValue={value(params, "startDate")}
            placeholder={t("addDate")}
          />
        </label>
        <label className="flex w-28 flex-col gap-0.5">
          <span className="text-xs font-semibold text-foreground">
            {t("endDate")}
          </span>
          <DateSegmentInput
            name="endDate"
            defaultValue={value(params, "endDate")}
            placeholder={t("addDate")}
          />
        </label>
      </div>
      <CarriedPriceInputs params={params} />
      <button
        type="submit"
        aria-label={t("submit")}
        className="ms-1 flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground transition-[background-color,transform] duration-200 hover:bg-accent-hover active:scale-[0.96]"
      >
        <Search size={18} strokeWidth={2.25} aria-hidden />
      </button>
    </Form>
  );
}

function MobilePill({ categories, params }: PillProps) {
  const t = useTranslations("nav.search");
  const tCommon = useTranslations("common");
  const [open, setOpen] = useState(false);
  const formId = "mobile-search-form";

  const categoryName = categories.find(
    (c) => String(c.id) === params.get("category"),
  )?.name;
  const area = params.get("area");
  const summary = [categoryName, area].filter(Boolean).join(" · ");

  return (
    <div className="flex min-w-0 flex-1 lg:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-12 w-full min-w-0 items-center gap-3 rounded-full border border-border bg-surface pe-1.5 ps-5 text-start shadow-float transition-shadow duration-200 active:scale-[0.99]"
      >
        <span
          className={clsx(
            "min-w-0 flex-1 truncate text-sm",
            summary ? "font-medium text-foreground" : "text-muted-foreground",
          )}
        >
          {summary || (
            <>
              <span className="sm:hidden">{t("submit")}</span>
              <span className="hidden sm:inline">{t("trigger")}</span>
            </>
          )}
        </span>
        <span
          aria-hidden
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground"
        >
          <Search size={16} strokeWidth={2.25} />
        </span>
      </button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t("dialogTitle")}
        closeLabel={tCommon("close")}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              {tCommon("cancel")}
            </Button>
            <Button type="submit" form={formId} size="lg">
              <Search size={16} strokeWidth={2} aria-hidden />
              {t("submit")}
            </Button>
          </>
        }
      >
        <Form
          id={formId}
          action="/listings"
          role="search"
          aria-label={t("label")}
          onSubmit={() => setOpen(false)}
          className="flex flex-col gap-5"
        >
          <Field label={t("categoryLabel")} htmlFor="mobile-search-category">
            <Select name="category" defaultValue={value(params, "category")}>
              <option value="">{t("anyCategory")}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t("areaLabel")} htmlFor="mobile-search-area">
            <Input
              name="area"
              defaultValue={value(params, "area")}
              placeholder={t("areaPlaceholder")}
              autoComplete="address-level2"
            />
          </Field>
          <div className="flex flex-col gap-2">
            <div className="grid gap-3 min-[400px]:grid-cols-2">
              <Field label={t("startDate")} htmlFor="mobile-search-start">
                <Input
                  type="date"
                  name="startDate"
                  defaultValue={value(params, "startDate")}
                />
              </Field>
              <Field label={t("endDate")} htmlFor="mobile-search-end">
                <Input
                  type="date"
                  name="endDate"
                  defaultValue={value(params, "endDate")}
                />
              </Field>
            </div>
            <p className="text-sm text-muted-foreground">{t("datesNote")}</p>
          </div>
          <CarriedPriceInputs params={params} />
        </Form>
      </Dialog>
    </div>
  );
}

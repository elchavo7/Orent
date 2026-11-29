"use client";

import { clsx } from "clsx";
import { Search, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Form from "next/form";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { formatDate, formatDateRange } from "@/lib/format";
import { DateRangeCalendar } from "./search/date-range-calendar";
import {
  AreaOptions,
  CategoryOptions,
  type SearchArea,
  type SearchCategory,
} from "./search/search-options";

export type { SearchArea, SearchCategory };

// Only discovery pages carry the search; elsewhere the header stays quiet.
const SEARCH_PATHS = new Set(["/", "/listings"]);

type Segment = "category" | "area" | "dates";
type Values = { category: string; area: string; startDate: string; endDate: string };

// Header search, modelled on Airbnb's: What · Where · When. Still a plain GET
// form to /listings with the params the browse page has always read
// (category, area, startDate, endDate) — price filters set on the browse page
// ride along as hidden inputs. Dates are carried but, as the browse page
// says, don't filter yet (the When panel repeats that note).
//
// Desktop (lg+): segmented bar whose active segment lifts into a white pill
// with its own panel underneath; picking a category advances to Where,
// picking a place advances to When. Below lg: one pill opening the same
// pickers in a bottom sheet.
export function SearchPill({
  categories,
  areas,
}: {
  categories: SearchCategory[];
  areas: SearchArea[];
}) {
  const pathname = usePathname();
  const params = useSearchParams();
  if (!SEARCH_PATHS.has(pathname)) return null;
  const initial: Values = {
    category: params.get("category") ?? "",
    area: params.get("area") ?? "",
    startDate: params.get("startDate") ?? "",
    endDate: params.get("endDate") ?? "",
  };
  // Remount on URL change so the fields show the current search.
  const key = params.toString();
  return (
    <>
      <DesktopSearch key={`d${key}`} categories={categories} areas={areas} initial={initial} params={params} />
      <MobileSearch key={`m${key}`} categories={categories} areas={areas} initial={initial} params={params} />
    </>
  );
}

type SearchProps = {
  categories: SearchCategory[];
  areas: SearchArea[];
  initial: Values;
  params: URLSearchParams;
};

// Hidden fields: the current values (only when set, so URLs stay clean) plus
// any price filters already applied on the browse page.
function HiddenFields({ values, params }: { values: Values; params: URLSearchParams }) {
  const carried = ["priceMin", "priceMax"].filter((n) => params.get(n));
  return (
    <>
      {(Object.keys(values) as (keyof Values)[]).map((name) =>
        values[name] ? <input key={name} type="hidden" name={name} value={values[name]} /> : null,
      )}
      {carried.map((name) => (
        <input key={name} type="hidden" name={name} value={params.get(name) ?? ""} />
      ))}
    </>
  );
}

function useSummaries(values: Values, categories: SearchCategory[]) {
  const locale = useLocale();
  const categoryName = categories.find((c) => String(c.id) === values.category)?.name ?? "";
  const dates =
    values.startDate && values.endDate
      ? formatDateRange(`${values.startDate}T00:00`, `${values.endDate}T00:00`, locale)
      : values.startDate
        ? formatDate(`${values.startDate}T00:00`, locale)
        : "";
  return { categoryName, dates, locale };
}

function ClearButton({ label, onClear }: { label: string; onClear: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onClear();
      }}
      className="absolute end-3 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full bg-surface-muted text-foreground transition-colors hover:bg-border"
    >
      <X size={12} strokeWidth={2.5} aria-hidden />
    </button>
  );
}

const panelClass =
  "absolute top-[calc(100%+0.75rem)] z-50 rounded-[2rem] border border-border-subtle bg-surface p-4 shadow-menu animate-menu-in";

function DesktopSearch({ categories, areas, initial, params }: SearchProps) {
  const t = useTranslations("nav.search");
  const [values, setValues] = useState<Values>(initial);
  const [active, setActive] = useState<Segment | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLInputElement>(null);
  const { categoryName, dates, locale } = useSummaries(values, categories);
  const set = (patch: Partial<Values>) => setValues((v) => ({ ...v, ...patch }));

  // Close on outside click / Escape, like Airbnb's search.
  useEffect(() => {
    if (!active) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setActive(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActive(null);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [active]);

  const segmentClass = (seg: Segment) =>
    clsx(
      "relative flex h-full min-w-0 flex-col justify-center gap-0.5 rounded-full px-6 text-start transition-[background-color,box-shadow] duration-200",
      active === seg
        ? "bg-surface shadow-float"
        : active
          ? "hover:bg-border-subtle"
          : "hover:bg-surface-muted",
    );
  const valueClass = (filled: boolean) =>
    clsx("truncate text-sm", filled ? "font-medium text-foreground" : "text-muted-foreground");

  return (
    <div ref={rootRef} className="relative hidden lg:block">
      <Form
        action="/listings"
        role="search"
        aria-label={t("label")}
        onSubmit={() => setActive(null)}
        className={clsx(
          "flex h-16 items-center rounded-full border border-border shadow-float transition-colors duration-200",
          active ? "bg-surface-muted" : "bg-surface",
        )}
      >
        {/* What */}
        <div className="relative h-full w-52">
          <button
            type="button"
            aria-expanded={active === "category"}
            onClick={() => setActive(active === "category" ? null : "category")}
            className={clsx(segmentClass("category"), "w-full")}
          >
            <span className="text-xs font-semibold text-foreground">{t("whatLabel")}</span>
            <span className={clsx(valueClass(Boolean(categoryName)), values.category && active === "category" && "pe-6")}>
              {categoryName || t("whatPlaceholder")}
            </span>
          </button>
          {/* Sibling, not child, of the segment button — no nested buttons. */}
          {values.category && active === "category" && (
            <ClearButton label={t("clearField")} onClear={() => set({ category: "" })} />
          )}
          {active === "category" && (
            <div className={clsx(panelClass, "start-0 w-[26rem]")}>
              <CategoryOptions
                categories={categories}
                value={values.category}
                onPick={(id) => {
                  set({ category: id });
                  setActive("area");
                  requestAnimationFrame(() => areaRef.current?.focus());
                }}
              />
            </div>
          )}
        </div>

        <Divider hidden={Boolean(active)} />

        {/* Where */}
        <div className="relative h-full w-60">
          <label className={clsx(segmentClass("area"), "w-full cursor-text")}>
            <span className="text-xs font-semibold text-foreground">{t("whereLabel")}</span>
            <input
              ref={areaRef}
              value={values.area}
              onChange={(e) => set({ area: e.target.value })}
              onFocus={() => setActive("area")}
              placeholder={t("areaPlaceholder")}
              autoComplete="off"
              className="w-full min-w-0 truncate border-0 bg-transparent p-0 pe-6 text-sm font-medium text-foreground placeholder:font-normal placeholder:text-muted-foreground focus:outline-none focus-visible:outline-none!"
            />
            {values.area && active === "area" && (
              <ClearButton
                label={t("clearField")}
                onClear={() => {
                  set({ area: "" });
                  areaRef.current?.focus();
                }}
              />
            )}
          </label>
          {active === "area" && (
            <div className={clsx(panelClass, "start-0 max-h-[70vh] w-[26rem] overflow-y-auto")}>
              <AreaOptions
                areas={areas}
                query={values.area}
                onPick={(area) => {
                  set({ area });
                  setActive("dates");
                }}
              />
            </div>
          )}
        </div>

        <Divider hidden={Boolean(active)} />

        {/* When */}
        <div className="relative h-full w-56">
          <button
            type="button"
            aria-expanded={active === "dates"}
            onClick={() => setActive(active === "dates" ? null : "dates")}
            className={clsx(segmentClass("dates"), "w-full")}
          >
            <span className="text-xs font-semibold text-foreground">{t("whenLabel")}</span>
            <span className={clsx(valueClass(Boolean(dates)), dates && active === "dates" && "pe-6")}>
              {dates || t("datesPlaceholder")}
            </span>
          </button>
          {values.startDate && active === "dates" && (
            <ClearButton label={t("clearField")} onClear={() => set({ startDate: "", endDate: "" })} />
          )}
        </div>
        {active === "dates" && (
          <div className={clsx(panelClass, "end-0 w-[44rem] p-8")}>
            <DateRangeCalendar
              start={values.startDate}
              end={values.endDate}
              onChange={(startDate, endDate) => set({ startDate, endDate })}
              locale={locale}
              labels={{ prev: t("prevMonth"), next: t("nextMonth") }}
            />
            <div className="mt-6 flex items-center justify-between gap-4 border-t border-border-subtle pt-4">
              <p className="text-xs text-muted-foreground">{t("datesNote")}</p>
              <button
                type="button"
                onClick={() => set({ startDate: "", endDate: "" })}
                className="shrink-0 text-sm font-semibold text-foreground underline underline-offset-4"
              >
                {t("clear")}
              </button>
            </div>
          </div>
        )}

        <HiddenFields values={{ ...values, area: "" }} params={params} />
        {/* The visible area input is unnamed (it's controlled); submit its value here. */}
        {values.area && <input type="hidden" name="area" value={values.area} />}

        <button
          type="submit"
          aria-label={t("submit")}
          className={clsx(
            "me-2 flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-accent font-semibold text-accent-foreground transition-[background-color,width,padding] duration-200 hover:bg-accent-hover active:scale-[0.97]",
            active ? "px-5" : "w-12",
          )}
        >
          <Search size={18} strokeWidth={2.5} aria-hidden />
          {active && <span className="text-[0.9375rem]">{t("submit")}</span>}
        </button>
      </Form>
    </div>
  );
}

function Divider({ hidden }: { hidden: boolean }) {
  return (
    <span
      aria-hidden
      className={clsx("h-8 w-px shrink-0 bg-border transition-opacity duration-200", hidden && "opacity-0")}
    />
  );
}

// Mobile sheet card, Airbnb-style accordion: one card open at a time; the
// collapsed ones show a single row (label · current value) that reopens them.
function SheetSection({
  title,
  summary,
  open,
  onOpen,
  children,
}: {
  title: string;
  summary: string;
  open: boolean;
  onOpen: () => void;
  children: ReactNode;
}) {
  if (!open) {
    return (
      <button
        type="button"
        onClick={onOpen}
        className="flex items-center justify-between gap-4 rounded-2xl border border-border-subtle px-5 py-4 text-sm shadow-card transition-shadow hover:shadow-float"
      >
        <span className="text-muted-foreground">{title}</span>
        <span className="truncate font-semibold text-foreground">{summary}</span>
      </button>
    );
  }
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-border-subtle p-5 shadow-float animate-fade-in">
      <h3 className="text-xl font-semibold text-foreground">{title}</h3>
      {children}
    </section>
  );
}

function MobileSearch({ categories, areas, initial, params }: SearchProps) {
  const t = useTranslations("nav.search");
  const tCommon = useTranslations("common");
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<Values>(initial);
  const [section, setSection] = useState<Segment>("category");
  const { categoryName, dates, locale } = useSummaries(values, categories);
  const set = (patch: Partial<Values>) => setValues((v) => ({ ...v, ...patch }));
  const formId = "mobile-search-form";
  const summary = [initial.area, categories.find((c) => String(c.id) === initial.category)?.name]
    .filter(Boolean)
    .join(" · ");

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
            <button
              type="button"
              onClick={() => {
                setValues({ category: "", area: "", startDate: "", endDate: "" });
                setSection("category");
              }}
              className="text-sm font-semibold text-foreground underline underline-offset-4"
            >
              {t("clear")}
            </button>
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
          className="flex flex-col gap-4"
        >
          <SheetSection
            title={t("whatLabel")}
            summary={categoryName || t("whatPlaceholder")}
            open={section === "category"}
            onOpen={() => setSection("category")}
          >
            <CategoryOptions
              categories={categories}
              value={values.category}
              onPick={(category) => {
                set({ category });
                setSection("area");
              }}
            />
          </SheetSection>
          <SheetSection
            title={t("whereLabel")}
            summary={values.area || t("anywhere")}
            open={section === "area"}
            onOpen={() => setSection("area")}
          >
            <Input
              value={values.area}
              onChange={(e) => set({ area: e.target.value })}
              placeholder={t("areaPlaceholder")}
              autoComplete="off"
              aria-label={t("whereLabel")}
            />
            <AreaOptions
              areas={areas}
              query={values.area}
              onPick={(area) => {
                set({ area });
                setSection("dates");
              }}
            />
          </SheetSection>
          <SheetSection
            title={t("whenLabel")}
            summary={dates || t("datesPlaceholder")}
            open={section === "dates"}
            onOpen={() => setSection("dates")}
          >
            <DateRangeCalendar
              months={1}
              start={values.startDate}
              end={values.endDate}
              onChange={(startDate, endDate) => set({ startDate, endDate })}
              locale={locale}
              labels={{ prev: t("prevMonth"), next: t("nextMonth") }}
            />
            <p className="text-xs text-muted-foreground">{t("datesNote")}</p>
          </SheetSection>
          <HiddenFields values={values} params={params} />
        </Form>
      </Dialog>
    </div>
  );
}

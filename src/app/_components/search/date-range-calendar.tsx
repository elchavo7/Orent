"use client";

import { clsx } from "clsx";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";

// Two-month range calendar (Airbnb "When" panel). Values are plain
// "YYYY-MM-DD" strings — the same format the browse page's startDate/endDate
// params have always used. Weeks start on Sunday (Israel). Labels come from
// Intl in the active locale, so Hebrew and English both read naturally, and
// the grid follows the document direction (RTL renders Sunday on the right).

function iso(d: Date) {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function addMonths(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth() + n, 1);
}

export function DateRangeCalendar({
  start,
  end,
  onChange,
  locale,
  months = 2,
  labels,
}: {
  start: string;
  end: string;
  onChange: (start: string, end: string) => void;
  locale: string;
  months?: 1 | 2;
  labels: { prev: string; next: string };
}) {
  const today = useMemo(() => iso(new Date()), []);
  const [view, setView] = useState(() => startOfMonth(start ? new Date(`${start}T00:00`) : new Date()));
  const [hover, setHover] = useState("");

  const intlLocale = locale === "en" ? "en-US" : "he-IL";
  const monthFmt = new Intl.DateTimeFormat(intlLocale, { month: "long", year: "numeric" });
  const weekdayFmt = new Intl.DateTimeFormat(intlLocale, { weekday: "narrow" });
  const dayLabelFmt = new Intl.DateTimeFormat(intlLocale, { dateStyle: "full" });
  // 2023-01-01 was a Sunday — a fixed anchor for weekday labels.
  const weekdays = Array.from({ length: 7 }, (_, i) => weekdayFmt.format(new Date(2023, 0, 1 + i)));

  const canGoBack = view > startOfMonth(new Date());

  function pick(day: string) {
    if (!start || end || day < start) onChange(day, "");
    else if (day === start) onChange("", "");
    else onChange(start, day);
  }

  // While choosing the end date, preview the range up to the hovered day.
  const rangeEnd = end || (start && hover > start ? hover : "");

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setView((v) => addMonths(v, -1))}
        disabled={!canGoBack}
        aria-label={labels.prev}
        className="absolute start-0 top-0 flex size-8 items-center justify-center rounded-full text-foreground transition-colors hover:bg-surface-muted disabled:pointer-events-none disabled:opacity-30"
      >
        <ChevronRight size={16} strokeWidth={2} className="ltr:-scale-x-100" aria-hidden />
      </button>
      <button
        type="button"
        onClick={() => setView((v) => addMonths(v, 1))}
        aria-label={labels.next}
        className="absolute end-0 top-0 flex size-8 items-center justify-center rounded-full text-foreground transition-colors hover:bg-surface-muted"
      >
        <ChevronLeft size={16} strokeWidth={2} className="ltr:-scale-x-100" aria-hidden />
      </button>

      <div className={clsx("grid gap-10", months === 2 && "md:grid-cols-2")}>
        {Array.from({ length: months }, (_, m) => {
          const month = addMonths(view, m);
          const lead = month.getDay();
          const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
          return (
            <div key={m} className={clsx(m === 1 && "hidden md:block")}>
              <p className="mb-4 text-center text-base font-semibold leading-8 text-foreground">
                {monthFmt.format(month)}
              </p>
              <div className="grid grid-cols-7 text-center text-xs font-semibold text-muted-foreground">
                {weekdays.map((w, i) => (
                  <span key={i} className="pb-2">
                    {w}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-y-1" onMouseLeave={() => setHover("")}>
                {Array.from({ length: lead }, (_, i) => (
                  <span key={`e${i}`} />
                ))}
                {Array.from({ length: days }, (_, i) => {
                  const date = new Date(month.getFullYear(), month.getMonth(), i + 1);
                  const day = iso(date);
                  const past = day < today;
                  const isStart = day === start;
                  const isEnd = day === end;
                  const inRange = Boolean(start && rangeEnd && day > start && day < rangeEnd);
                  const edgeOfRange = Boolean(start && rangeEnd) && (isStart || day === rangeEnd);
                  return (
                    <div
                      key={day}
                      className={clsx(
                        "relative flex h-11 items-center justify-center",
                        inRange && "bg-surface-muted",
                        edgeOfRange && isStart && "bg-linear-to-l rtl:bg-linear-to-r from-surface-muted from-50% to-transparent to-50%",
                        edgeOfRange && !isStart && "bg-linear-to-r rtl:bg-linear-to-l from-surface-muted from-50% to-transparent to-50%",
                      )}
                    >
                      <button
                        type="button"
                        disabled={past}
                        onClick={() => pick(day)}
                        onMouseEnter={() => setHover(day)}
                        aria-pressed={isStart || isEnd}
                        aria-label={dayLabelFmt.format(date)}
                        className={clsx(
                          "relative flex size-11 items-center justify-center rounded-full text-sm font-semibold tabular-nums transition-colors duration-150",
                          past && "cursor-not-allowed text-muted-foreground/40 line-through decoration-1",
                          !past && !(isStart || isEnd) && "text-foreground hover:ring-1 hover:ring-foreground",
                          (isStart || isEnd) && "bg-foreground text-background",
                        )}
                      >
                        {i + 1}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

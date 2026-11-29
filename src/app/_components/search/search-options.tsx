"use client";

import { clsx } from "clsx";
import { Globe, LayoutGrid, MapPin, Search, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { resolveIcon } from "@/lib/icons";

export type SearchCategory = { id: number; name: string; icon: string | null; count: number };
export type SearchArea = { name: string; count: number };

// One suggestion row, Airbnb-style: a soft 56px icon tile, a title and a
// muted subtitle. `selected` tints the tile with the accent so the current
// choice is visible when the panel is reopened.
function OptionRow({
  icon: Icon,
  title,
  subtitle,
  selected,
  onPick,
}: {
  icon: LucideIcon;
  title: ReactNode;
  subtitle?: ReactNode;
  selected?: boolean;
  onPick: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onPick}
        aria-pressed={selected}
        className="flex w-full items-center gap-4 rounded-xl p-2 text-start transition-colors duration-150 hover:bg-surface-muted focus-visible:bg-surface-muted"
      >
        <span
          aria-hidden
          className={clsx(
            "flex size-14 shrink-0 items-center justify-center rounded-xl transition-colors",
            selected ? "bg-accent-muted text-accent" : "bg-surface-muted text-foreground",
          )}
        >
          <Icon size={24} strokeWidth={1.5} />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-[0.9375rem] text-foreground">{title}</span>
          {subtitle && <span className="truncate text-sm text-muted-foreground">{subtitle}</span>}
        </span>
      </button>
    </li>
  );
}

export function CategoryOptions({
  categories,
  value,
  onPick,
}: {
  categories: SearchCategory[];
  value: string;
  onPick: (id: string) => void;
}) {
  const t = useTranslations("nav.search");
  const total = categories.reduce((sum, c) => sum + c.count, 0);
  return (
    <div className="flex flex-col gap-2">
      <p className="px-2 text-xs font-semibold text-foreground">{t("categoryPanelTitle")}</p>
      <ul className="flex flex-col">
        <OptionRow
          icon={LayoutGrid}
          title={t("anyCategory")}
          subtitle={t("itemsCount", { count: total })}
          selected={!value}
          onPick={() => onPick("")}
        />
        {categories.map((c) => (
          <OptionRow
            key={c.id}
            icon={resolveIcon(c.icon)}
            title={c.name}
            subtitle={t("itemsCount", { count: c.count })}
            selected={value === String(c.id)}
            onPick={() => onPick(String(c.id))}
          />
        ))}
      </ul>
    </div>
  );
}

// Bolds the typed part of a suggestion, like Airbnb's autocomplete.
function Highlight({ text, query }: { text: string; query: string }) {
  const i = text.toLowerCase().indexOf(query.toLowerCase());
  if (!query || i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <strong className="font-semibold">{text.slice(i, i + query.length)}</strong>
      {text.slice(i + query.length)}
    </>
  );
}

export function AreaOptions({
  areas,
  query,
  onPick,
}: {
  areas: SearchArea[];
  query: string;
  onPick: (area: string) => void;
}) {
  const t = useTranslations("nav.search");
  const q = query.trim();
  const matches = q ? areas.filter((a) => a.name.toLowerCase().includes(q.toLowerCase())) : areas.slice(0, 5);
  const exact = matches.some((a) => a.name.toLowerCase() === q.toLowerCase());

  return (
    <div className="flex flex-col gap-2">
      {!q && <p className="px-2 text-xs font-semibold text-foreground">{t("areaPanelTitle")}</p>}
      <ul className="flex flex-col">
        {!q && (
          <OptionRow icon={Globe} title={t("anywhere")} subtitle={t("anywhereHint")} onPick={() => onPick("")} />
        )}
        {matches.map((a) => (
          <OptionRow
            key={a.name}
            icon={MapPin}
            title={<Highlight text={a.name} query={q} />}
            subtitle={t("itemsCount", { count: a.count })}
            onPick={() => onPick(a.name)}
          />
        ))}
        {q && !exact && (
          <OptionRow
            icon={Search}
            title={t("searchFor", { query: q })}
            subtitle={matches.length ? t("searchForHint") : t("noAreaMatch")}
            onPick={() => onPick(q)}
          />
        )}
      </ul>
    </div>
  );
}

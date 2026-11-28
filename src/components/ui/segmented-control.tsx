import Link from "next/link";
import { clsx } from "clsx";
import type { NavItem } from "./tabs";

// Link-based pill switcher for 2–4 mutually exclusive views/filters (e.g.
// locale, list scope). Active item is a raised white pill on a muted track.
export function SegmentedControl({
  items,
  label,
  className,
}: {
  items: NavItem[];
  label: string;
  className?: string;
}) {
  return (
    <nav aria-label={label} className={clsx("inline-flex", className)}>
      <ul className="inline-flex gap-1 rounded-full bg-surface-muted p-1">
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={clsx(
                "inline-flex h-8 items-center rounded-full px-4 text-sm font-medium transition-[color,background-color,box-shadow] duration-200",
                item.active
                  ? "bg-surface text-foreground shadow-card"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

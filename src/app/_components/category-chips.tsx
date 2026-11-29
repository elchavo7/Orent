import { clsx } from "clsx";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";

export type CategoryTab = {
  href: string;
  label: string;
  icon: LucideIcon;
  active?: boolean;
};

// Airbnb-style category bar (home + browse): icon above a short label, the
// active tab gets the foreground color and a 2px underline, the rest stay
// muted and pick up a quiet underline on hover. Scrolls sideways on narrow
// screens instead of wrapping. Icons come from category data (see
// src/lib/icons.ts), so a new category brings its own.
export function CategoryTabs({
  items,
  label,
  className,
}: {
  items: CategoryTab[];
  label: string;
  className?: string;
}) {
  return (
    <nav aria-label={label} className={clsx("min-w-0", className)}>
      <ul className="-mx-1 flex gap-6 overflow-x-auto px-1 [scrollbar-width:none] sm:gap-8 [&::-webkit-scrollbar]:hidden">
        {items.map(({ href, label: itemLabel, icon: Icon, active }) => (
          <li key={href} className="shrink-0">
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={clsx(
                "group flex flex-col items-center gap-2 border-b-2 pb-2.5 pt-1 text-xs font-semibold transition-[color,border-color,opacity] duration-200",
                active
                  ? "border-foreground text-foreground"
                  : "border-transparent text-muted-foreground hover:border-border hover:text-foreground",
              )}
            >
              <Icon
                size={26}
                strokeWidth={active ? 1.9 : 1.5}
                aria-hidden
                className="transition-transform duration-200 group-hover:-translate-y-0.5"
              />
              <span className="whitespace-nowrap">{itemLabel}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

import Link from "next/link";
import { clsx } from "clsx";

export type NavItem = { href: string; label: string; active?: boolean };

// Link-based underline tabs (page sections like admin areas, bookings
// renter/owner). The active item gets aria-current="page" and a 2px
// foreground underline. Scrolls horizontally on narrow screens.
export function Tabs({
  items,
  label,
  className,
}: {
  items: NavItem[];
  label: string;
  className?: string;
}) {
  return (
    <nav aria-label={label} className={clsx("border-b border-border", className)}>
      <ul className="-mb-px flex gap-6 overflow-x-auto">
        {items.map((item) => (
          <li key={item.href} className="shrink-0">
            <Link
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={clsx(
                "inline-flex h-12 items-center border-b-2 text-sm font-medium transition-colors duration-200",
                item.active
                  ? "border-foreground text-foreground"
                  : "border-transparent text-muted-foreground hover:border-border-strong hover:text-foreground",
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

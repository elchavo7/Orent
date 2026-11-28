import { clsx } from "clsx";
import Link from "next/link";
import type { NavItem } from "@/components/ui/tabs";

// Horizontal row of category pill links (home + browse). Scrolls sideways on
// narrow screens instead of wrapping or widening the page. Active chip is a
// filled foreground pill; the rest are hairline-bordered.
export function CategoryChips({
  items,
  label,
  className,
}: {
  items: NavItem[];
  label: string;
  className?: string;
}) {
  return (
    <nav aria-label={label} className={clsx("min-w-0", className)}>
      <ul className="-m-1 flex gap-2 overflow-x-auto p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map((item) => (
          <li key={item.href} className="shrink-0">
            <Link
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={clsx(
                "inline-flex h-10 items-center rounded-full border px-4 text-sm font-medium transition-[color,background-color,border-color] duration-200",
                item.active
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-surface text-foreground hover:border-foreground",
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

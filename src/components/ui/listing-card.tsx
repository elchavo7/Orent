import Link from "next/link";
import { ImageOff } from "lucide-react";
import { clsx } from "clsx";

// Airbnb-style listing tile: photo first (4:3, 12px radius, no card border),
// then title / category · area / price. Hover scales the photo slightly.
// `badge` is an optional real-data label (e.g. the category) shown as a white
// pill over the image's start corner. Title is user content — never translated.
export function ListingCard({
  href,
  title,
  imageUrl,
  subtitle,
  price,
  perDayLabel,
  badge,
  className,
}: {
  href: string;
  title: string;
  imageUrl: string | null;
  subtitle?: string;
  price: string;
  perDayLabel: string;
  badge?: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={clsx("group flex min-w-0 flex-col gap-2.5 rounded-xl focus-visible:outline-offset-4", className)}
    >
      <div className="relative aspect-[20/19] w-full overflow-hidden rounded-xl bg-surface-muted">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- public storage URL, arbitrary host
          <img
            src={imageUrl}
            alt=""
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <ImageOff size={28} strokeWidth={1.5} aria-hidden className="text-muted-foreground" />
          </div>
        )}
        {badge && (
          <span className="absolute start-2.5 top-2.5 max-w-[calc(100%-1.25rem)] truncate rounded-full bg-white px-2.5 py-1 text-[0.6875rem] font-semibold leading-none text-neutral-900 shadow-card">
            {badge}
          </span>
        )}
      </div>
      <div className="flex flex-col px-0.5 text-sm leading-snug">
        <span className="truncate font-semibold text-foreground">{title}</span>
        {subtitle && <span className="truncate text-muted-foreground">{subtitle}</span>}
        <span className="mt-0.5 text-foreground">
          <span className="font-semibold tabular-nums">{price}</span>{" "}
          <span className="text-muted-foreground">{perDayLabel}</span>
        </span>
      </div>
    </Link>
  );
}

// Shared responsive grid for listing cards — Airbnb density: 2 per row on
// phones, ~180px cards from tablet up — 7 per row at 1440px like Airbnb.
export const LISTING_GRID =
  "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 wide:grid-cols-7";

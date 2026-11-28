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
      className={clsx("group flex flex-col gap-3 rounded-xl focus-visible:outline-offset-4", className)}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-surface-muted">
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
          <span className="absolute start-3 top-3 max-w-[calc(100%-1.5rem)] truncate rounded-full bg-white px-3 py-1 text-xs font-semibold text-neutral-900 shadow-card">
            {badge}
          </span>
        )}
      </div>
      <div className="flex flex-col gap-0.5 px-0.5 text-[0.9375rem]">
        <span className="truncate font-semibold text-foreground">{title}</span>
        {subtitle && <span className="truncate text-muted-foreground">{subtitle}</span>}
        <span className="mt-1 text-foreground">
          <span className="font-semibold tabular-nums">{price}</span>{" "}
          <span className="text-muted-foreground">{perDayLabel}</span>
        </span>
      </div>
    </Link>
  );
}

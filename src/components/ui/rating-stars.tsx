import { Star } from "lucide-react";
import { clsx } from "clsx";

// Drawn stars, not a repeated "★" text character — one consistent icon
// family across the app (lucide-react), not a Unicode-glyph stand-in.
export function RatingStars({ rating, size = 16 }: { rating: number; size?: number }) {
  const rounded = Math.round(rating);
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} / 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          size={size}
          strokeWidth={1.5}
          aria-hidden
          className={clsx(i < rounded ? "fill-foreground text-foreground" : "fill-none text-border-strong")}
        />
      ))}
    </span>
  );
}

// Airbnb-style compact rating: one small filled star + "4.9 (12)".
// `label` is the accessible, translated sentence (e.g. t("rating", {...}));
// the visible numbers are locale-neutral.
export function RatingInline({
  rating,
  count,
  label,
  className,
}: {
  rating: number;
  count?: number;
  label?: string;
  className?: string;
}) {
  return (
    <span
      className={clsx("inline-flex items-center gap-1 text-sm tabular-nums text-foreground", className)}
      aria-label={label}
      role={label ? "img" : undefined}
    >
      <Star size={13} strokeWidth={1.5} aria-hidden className="fill-foreground text-foreground" />
      <span aria-hidden={label ? true : undefined}>
        {formatRating(rating)}
        {count !== undefined && <span className="text-muted-foreground"> ({count})</span>}
      </span>
    </span>
  );
}

// 5 → "5.0", 4.9 → "4.9", 4.923 → "4.92"
function formatRating(rating: number) {
  const tenths = rating * 10;
  return Math.abs(Math.round(tenths) - tenths) < 1e-9 ? rating.toFixed(1) : rating.toFixed(2);
}

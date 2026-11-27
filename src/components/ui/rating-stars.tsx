import { Star } from "lucide-react";
import { clsx } from "clsx";

// Drawn stars, not a repeated "★" text character — one consistent icon
// family across the app (lucide-react), not a Unicode-glyph stand-in.
export function RatingStars({ rating, size = 16 }: { rating: number; size?: number }) {
  const rounded = Math.round(rating);
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          size={size}
          strokeWidth={1.5}
          className={clsx(i < rounded ? "fill-accent text-accent" : "fill-none text-border")}
        />
      ))}
    </span>
  );
}

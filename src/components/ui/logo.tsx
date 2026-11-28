import { clsx } from "clsx";

// O Rent mark: a rounded tile in the accent color holding a circular arrow —
// the "O" doubles as the rent-and-return loop (an item goes out, comes back).
// Drawn in currentColor for the tile so it follows the accent token in both
// themes; the loop is the accent-foreground color for contrast.
export function LogoMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={clsx("shrink-0 text-accent", className)}
    >
      <rect width="32" height="32" rx="9" fill="currentColor" />
      <g
        fill="none"
        stroke="var(--accent-foreground)"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Ring open at the top: from -60° clockwise around to -120°. */}
        <path d="M20.25 8.64 A8.5 8.5 0 1 1 11.75 8.64" />
        {/* Arrowhead at the ring's end, pointing along the loop. */}
        <path d="M9.71 7.51 L13.66 7.54 L11.71 10.97" />
      </g>
      <circle cx="20.25" cy="8.64" r="1.7" fill="var(--accent-foreground)" />
    </svg>
  );
}

// Mark + wordmark. The wordmark is real text (Latin "O Rent" in both locales,
// it's the brand name), so it stays crisp and is read by screen readers via
// the surrounding link's label.
export function Logo({
  className,
  wordmarkClassName,
}: {
  className?: string;
  /** e.g. "hidden sm:inline" to show the mark alone on small screens. */
  wordmarkClassName?: string;
}) {
  return (
    <span className={clsx("inline-flex items-center gap-2", className)} dir="ltr">
      <LogoMark size={32} />
      <span
        className={clsx(
          "text-[1.3125rem] font-bold tracking-tight text-foreground",
          wordmarkClassName,
        )}
      >
        O&nbsp;Rent
      </span>
    </span>
  );
}

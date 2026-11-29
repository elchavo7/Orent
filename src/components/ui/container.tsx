import { clsx } from "clsx";
import type { ElementType, ReactNode } from "react";

// Page-width wrapper: 1280px max, 24px side padding on mobile → 40px → 80px
// (Airbnb rhythm). `wide` (1760px, 48px side padding at xl) is for the
// header, footer and listing grids — Airbnb runs those near full width so
// more cards fit per row. `narrow` is for single-column forms (auth,
// onboarding, create-listing) that read badly at full width.
const sizes = {
  default: "max-w-7xl xl:px-20",
  wide: "max-w-[1760px] xl:px-12",
  narrow: "max-w-2xl",
} as const;

export function Container({
  as: Tag = "div",
  size = "default",
  className,
  children,
}: {
  as?: ElementType;
  size?: keyof typeof sizes;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Tag className={clsx("mx-auto w-full px-6 md:px-10", sizes[size], className)}>
      {children}
    </Tag>
  );
}

import { clsx } from "clsx";
import type { ElementType, ReactNode } from "react";

// Page-width wrapper: 1280px max, 24px side padding on mobile → 40px → 80px
// (Airbnb rhythm). `narrow` is for single-column forms (auth, onboarding,
// create-listing) that read badly at full width.
export function Container({
  as: Tag = "div",
  size = "default",
  className,
  children,
}: {
  as?: ElementType;
  size?: "default" | "narrow";
  className?: string;
  children: ReactNode;
}) {
  return (
    <Tag
      className={clsx(
        "mx-auto w-full px-6 md:px-10",
        size === "default" ? "max-w-7xl xl:px-20" : "max-w-2xl",
        className,
      )}
    >
      {children}
    </Tag>
  );
}

import { clsx } from "clsx";
import type { ElementType, ReactNode } from "react";

export type CardPadding = "none" | "sm" | "md" | "lg";

const paddingClasses: Record<CardPadding, string> = {
  none: "",
  sm: "p-4",
  md: "p-6",
  lg: "p-6 sm:p-8",
};

// Surface panel: hairline border, 16px radius, no shadow. `elevated` is for
// genuinely floating things only (sticky booking card) — it swaps the border
// for shadow-float.
export function Card({
  as: Tag = "div",
  padding = "md",
  elevated = false,
  className,
  children,
}: {
  as?: ElementType;
  padding?: CardPadding;
  elevated?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Tag
      className={clsx(
        "rounded-2xl bg-surface",
        elevated ? "border border-border-subtle shadow-float" : "border border-border",
        paddingClasses[padding],
        className,
      )}
    >
      {children}
    </Tag>
  );
}

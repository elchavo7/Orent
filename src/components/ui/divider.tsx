import { clsx } from "clsx";

const spacingClasses = {
  none: "",
  md: "my-6",
  lg: "my-8",
} as const;

// Hairline section separator (listing detail sections, menu groups).
export function Divider({
  spacing = "none",
  className,
}: {
  spacing?: keyof typeof spacingClasses;
  className?: string;
}) {
  return <hr className={clsx("border-0 border-t border-border", spacingClasses[spacing], className)} />;
}

import Link from "next/link";
import { clsx } from "clsx";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { buttonClassName } from "./button";

// Empty list / no results. Teaches what belongs here and offers the one next
// step that fills it. Pass either `action` (any node) or `actionHref` +
// `actionLabel` for the common "go do X" link-button.
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  actionHref,
  actionLabel,
  className,
}: {
  icon?: LucideIcon;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  actionHref?: string;
  actionLabel?: string;
  className?: string;
}) {
  return (
    <div
      className={clsx(
        "flex flex-col items-center gap-3 rounded-2xl border border-border px-6 py-12 text-center",
        className,
      )}
    >
      {Icon && <Icon size={32} strokeWidth={1.5} aria-hidden className="text-muted-foreground" />}
      <div className="flex max-w-sm flex-col gap-1">
        <p className="text-lg font-semibold text-foreground">{title}</p>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {action ??
        (actionHref && actionLabel && (
          <Link href={actionHref} className={buttonClassName("secondary", "mt-2")}>
            {actionLabel}
          </Link>
        ))}
    </div>
  );
}

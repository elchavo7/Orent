import { clsx } from "clsx";
import type { ReactNode } from "react";

// Top-of-page title block. Title 26–32px semibold, optional muted description,
// optional actions that sit at the end edge on wide screens and wrap below on
// mobile.
export function PageHeader({
  title,
  description,
  actions,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header
      className={clsx(
        "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className="flex min-w-0 flex-col gap-1.5">
        <h1 className="text-[1.625rem] font-semibold tracking-tight text-foreground sm:text-[2rem]">
          {title}
        </h1>
        {description && <p className="max-w-2xl text-base text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div>}
    </header>
  );
}

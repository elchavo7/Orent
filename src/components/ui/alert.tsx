import { clsx } from "clsx";
import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export type AlertTone = "info" | "success" | "warning" | "danger";

const tones: Record<AlertTone, { box: string; icon: string; Icon: LucideIcon }> = {
  info: { box: "border-border bg-surface-muted", icon: "text-foreground", Icon: Info },
  success: { box: "border-success/25 bg-success-muted", icon: "text-success", Icon: CircleCheck },
  warning: { box: "border-warning/25 bg-warning-muted", icon: "text-warning", Icon: TriangleAlert },
  danger: { box: "border-danger/25 bg-danger-muted", icon: "text-danger", Icon: CircleAlert },
};

// Inline status message (form result, verification gate, booking notice).
// Danger uses role="alert" so screen readers announce it; others are polite.
export function Alert({
  tone = "info",
  title,
  children,
  icon,
  action,
  className,
}: {
  tone?: AlertTone;
  title?: ReactNode;
  children?: ReactNode;
  /** Override the tone's default icon, or `false` for none. */
  icon?: LucideIcon | false;
  /** Optional trailing action (link/button). */
  action?: ReactNode;
  className?: string;
}) {
  const t = tones[tone];
  const Icon = icon === false ? null : (icon ?? t.Icon);
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={clsx("flex gap-3 rounded-xl border p-4 text-sm text-foreground", t.box, className)}
    >
      {Icon && <Icon size={20} strokeWidth={1.75} aria-hidden className={clsx("mt-px shrink-0", t.icon)} />}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className="text-foreground/85">{children}</div>}
        {action && <div className="mt-2">{action}</div>}
      </div>
    </div>
  );
}

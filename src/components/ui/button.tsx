import { clsx } from "clsx";
import { forwardRef } from "react";
import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "danger" | "warning" | "ghost";

// One shared class string per variant so a <Link> styled as a button (e.g.
// "sign in to continue") stays pixel-identical to the real <button>.
export const buttonVariants: Record<ButtonVariant, string> = {
  primary: "bg-accent text-accent-foreground hover:bg-accent-hover",
  secondary: "border border-border bg-surface text-foreground hover:bg-surface-muted",
  danger: "border border-danger/30 bg-danger-muted text-danger hover:bg-danger/20",
  warning: "border border-warning/30 bg-warning-muted text-warning hover:bg-warning/20",
  ghost: "text-foreground hover:bg-surface-muted",
};

export const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50";

export function buttonClassName(variant: ButtonVariant = "primary", className?: string) {
  return clsx(buttonBase, buttonVariants[variant], className);
}

export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }
>(({ variant = "primary", className, type = "button", ...props }, ref) => (
  <button ref={ref} type={type} className={buttonClassName(variant, className)} {...props} />
));
Button.displayName = "Button";

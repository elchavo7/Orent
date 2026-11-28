import { clsx } from "clsx";
import { forwardRef } from "react";
import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "danger" | "warning" | "ghost" | "link";
export type ButtonSize = "sm" | "md" | "lg";

// One shared class string per variant so a <Link> styled as a button (e.g.
// "sign in to continue") stays pixel-identical to the real <button>.
export const buttonVariants: Record<ButtonVariant, string> = {
  primary: "bg-accent text-accent-foreground hover:bg-accent-hover",
  secondary: "border border-border-strong bg-surface text-foreground hover:border-foreground hover:bg-surface-muted",
  danger: "border border-danger/30 bg-danger-muted text-danger hover:bg-danger/15",
  warning: "border border-warning/30 bg-warning-muted text-warning hover:bg-warning/15",
  ghost: "text-foreground hover:bg-surface-muted",
  // Inline text action: no box, underline on hover. Size padding is dropped.
  link: "h-auto! px-0! text-foreground underline underline-offset-4 decoration-1 hover:text-accent",
};

// md = 40px default control; lg = 48px main CTA (booking, submit, hero);
// sm = 32px compact row actions.
export const buttonSizes: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-sm",
  md: "h-10 px-4 text-sm",
  lg: "h-12 px-6 text-base",
};

export const buttonBase =
  "inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-200 ease-out active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50";

export function buttonClassName(
  variant: ButtonVariant = "primary",
  className?: string,
  size: ButtonSize = "md",
) {
  return clsx(buttonBase, buttonSizes[size], buttonVariants[variant], className);
}

export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize }
>(({ variant = "primary", size = "md", className, type = "button", ...props }, ref) => (
  <button ref={ref} type={type} className={buttonClassName(variant, className, size)} {...props} />
));
Button.displayName = "Button";

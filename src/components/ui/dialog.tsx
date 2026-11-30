"use client";

import { clsx } from "clsx";
import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";

// Modal built on the native <dialog> element: focus trapping, Escape-to-close,
// inert background and top-layer stacking come from the browser, so there is
// no portal/focus-trap code to maintain. Centered card on desktop; on mobile
// (`variant="sheet"`, the default) it docks to the bottom as a sheet.
//
// Controlled: parent owns `open` and receives `onClose` (Escape, backdrop
// click, close button). Content is rendered only while open so forms inside
// reset between openings.
export function Dialog({
  open,
  onClose,
  title,
  description,
  closeLabel,
  children,
  footer,
  variant = "sheet",
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  /** Translated accessible label for the close (X) button. */
  closeLabel: string;
  children: ReactNode;
  /** Optional sticky action row (e.g. Cancel / Confirm buttons). */
  footer?: ReactNode;
  /** "sheet": bottom sheet on mobile, centered from sm. "center": always centered. */
  variant?: "sheet" | "center";
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        // A click whose target is the <dialog> itself landed on the backdrop.
        if (e.target === ref.current) onClose();
      }}
      aria-labelledby={titleId}
      className={clsx(
        "m-0 max-h-[90dvh] w-full max-w-none overflow-hidden bg-surface p-0 text-foreground shadow-menu backdrop:bg-black/50 backdrop:animate-fade-in open:flex open:flex-col open:animate-menu-in",
        variant === "sheet"
          ? "mt-auto rounded-t-2xl sm:m-auto sm:max-w-lg sm:rounded-2xl"
          : "m-auto max-w-[calc(100%-2rem)] rounded-2xl sm:max-w-lg",
        className,
      )}
    >
      {open && (
        <>
          <header className="relative flex min-h-16 shrink-0 items-center justify-center border-b border-border px-14 py-4 text-center">
            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel}
              className="absolute start-4 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-foreground transition-colors hover:bg-surface-muted"
            >
              <X size={16} strokeWidth={2} />
            </button>
            <div className="flex flex-col gap-0.5">
              <h2 id={titleId} className="text-base font-semibold">
                {title}
              </h2>
              {description && <p className="text-sm text-muted-foreground">{description}</p>}
            </div>
          </header>
          {/* flex-auto + min-h-0, not flex-1: iOS Safari resolves flex-1's 0%
              basis to zero inside a max-height-only flex column, collapsing
              the body so only header + footer show at the bottom. */}
          <div className="min-h-0 flex-auto overflow-y-auto px-6 py-6">{children}</div>
          {footer && (
            <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-border px-6 py-4">
              {footer}
            </footer>
          )}
        </>
      )}
    </dialog>
  );
}

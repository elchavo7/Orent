import type { ReactNode } from "react";

// Centered single-task layout for sign-in/up and onboarding steps. On phones
// the form sits straight on the canvas (no card chrome); from sm up it gets
// the 568px hairline card (Airbnb's auth modal width).
export function AuthShell({
  eyebrow,
  title,
  subtitle,
  children,
  footer,
}: {
  /** Small line above the title, e.g. "Step 1 of 2". */
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  /** Muted line(s) below the card: cross-links, consent. */
  footer?: ReactNode;
}) {
  return (
    <main className="flex flex-1 justify-center py-8 sm:px-6 sm:py-16">
      <div className="flex w-full max-w-[568px] flex-col gap-6">
        <section className="flex flex-col gap-8 bg-surface px-6 sm:rounded-2xl sm:border sm:border-border sm:p-10">
          <header className="flex flex-col gap-2">
            {eyebrow && <p className="text-sm font-medium text-muted-foreground">{eyebrow}</p>}
            <h1 className="text-[1.625rem] font-semibold tracking-tight text-foreground">{title}</h1>
            {subtitle && <p className="text-base text-muted-foreground">{subtitle}</p>}
          </header>
          {children}
        </section>
        {footer && (
          <div className="flex flex-col items-center gap-3 px-6 text-center text-sm text-muted-foreground">
            {footer}
          </div>
        )}
      </div>
    </main>
  );
}

// "Step 1 of 2" with a two-segment progress bar. Purely presentational.
export function StepIndicator({ current, total, label }: { current: number; total: number; label: string }) {
  return (
    <span className="flex flex-col gap-2">
      <span>{label}</span>
      <span className="flex gap-1.5" aria-hidden>
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={`h-1 flex-1 rounded-full ${i < current ? "bg-foreground" : "bg-border"}`}
          />
        ))}
      </span>
    </span>
  );
}

import type { ReactNode } from "react";

// Long-form building blocks shared by the legal pages: one h1 block and
// h2 sections with a comfortable reading rhythm.
export function LegalArticle({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  return (
    <article className="flex flex-col gap-10">
      <header className="flex flex-col gap-3">
        <h1 className="text-[1.625rem] font-semibold tracking-tight text-foreground sm:text-[2rem]">
          {title}
        </h1>
        {intro && <p className="text-lg leading-relaxed text-muted-foreground">{intro}</p>}
      </header>
      {children}
    </article>
  );
}

export function LegalSection({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold text-foreground">{heading}</h2>
      <div className="text-base leading-[1.75] text-foreground">{children}</div>
    </section>
  );
}

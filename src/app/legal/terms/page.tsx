import { getTranslations } from "next-intl/server";

export default async function TermsPage() {
  const t = await getTranslations("legal.terms");
  const userResponsibilityItems = t.raw("userResponsibility.items") as string[];

  return (
    <article className="flex flex-col gap-8">
      <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-foreground">{t("serviceNature.heading")}</h2>
        <p className="leading-relaxed text-foreground">{t("serviceNature.body")}</p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-foreground">{t("commission.heading")}</h2>
        <p className="leading-relaxed text-foreground">{t("commission.body")}</p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-foreground">{t("userResponsibility.heading")}</h2>
        <ul className="list-inside list-disc leading-relaxed text-foreground">
          {userResponsibilityItems.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-foreground">{t("liability.heading")}</h2>
        <p className="leading-relaxed text-foreground">{t("liability.body")}</p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-foreground">{t("pilotStage.heading")}</h2>
        <p className="leading-relaxed text-foreground">{t("pilotStage.body")}</p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-foreground">{t("contact.heading")}</h2>
        <p className="leading-relaxed text-foreground">{t("contact.body")}</p>
      </section>
    </article>
  );
}

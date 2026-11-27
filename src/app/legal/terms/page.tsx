import { getTranslations } from "next-intl/server";

export default async function TermsPage() {
  const t = await getTranslations("legal.terms");
  const userResponsibilityItems = t.raw("userResponsibility.items") as string[];

  return (
    <article className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">{t("title")}</h1>

      <section>
        <h2 className="font-medium">{t("serviceNature.heading")}</h2>
        <p>{t("serviceNature.body")}</p>
      </section>

      <section>
        <h2 className="font-medium">{t("commission.heading")}</h2>
        <p>{t("commission.body")}</p>
      </section>

      <section>
        <h2 className="font-medium">{t("userResponsibility.heading")}</h2>
        <ul className="list-inside list-disc">
          {userResponsibilityItems.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="font-medium">{t("liability.heading")}</h2>
        <p>{t("liability.body")}</p>
      </section>

      <section>
        <h2 className="font-medium">{t("pilotStage.heading")}</h2>
        <p>{t("pilotStage.body")}</p>
      </section>

      <section>
        <h2 className="font-medium">{t("contact.heading")}</h2>
        <p>{t("contact.body")}</p>
      </section>
    </article>
  );
}

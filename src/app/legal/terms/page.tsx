import { getTranslations } from "next-intl/server";
import { LegalArticle, LegalSection } from "../legal-section";

export default async function TermsPage() {
  const t = await getTranslations("legal.terms");
  const userResponsibilityItems = t.raw("userResponsibility.items") as string[];

  return (
    <LegalArticle title={t("title")}>
      <LegalSection heading={t("serviceNature.heading")}>
        <p>{t("serviceNature.body")}</p>
      </LegalSection>
      <LegalSection heading={t("commission.heading")}>
        <p>{t("commission.body")}</p>
      </LegalSection>
      <LegalSection heading={t("userResponsibility.heading")}>
        <ul className="flex list-disc flex-col gap-2 ps-5 marker:text-muted-foreground">
          {userResponsibilityItems.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      </LegalSection>
      <LegalSection heading={t("liability.heading")}>
        <p>{t("liability.body")}</p>
      </LegalSection>
      <LegalSection heading={t("pilotStage.heading")}>
        <p>{t("pilotStage.body")}</p>
      </LegalSection>
      <LegalSection heading={t("contact.heading")}>
        <p>{t("contact.body")}</p>
      </LegalSection>
    </LegalArticle>
  );
}

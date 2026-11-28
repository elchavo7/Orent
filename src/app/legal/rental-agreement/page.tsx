import { getTranslations } from "next-intl/server";
import { LegalArticle, LegalSection } from "../legal-section";

const SECTIONS = [
  "rentalPeriod",
  "rentalFee",
  "deposit",
  "pickupReturnConfirmation",
  "cancellationPolicy",
  "damagesDisputes",
  "pilotStageFooter",
] as const;

export default async function RentalAgreementPage() {
  const t = await getTranslations("legal.rentalAgreement");

  return (
    <LegalArticle title={t("title")} intro={t("intro")}>
      {SECTIONS.map((key) => (
        <LegalSection key={key} heading={t(`${key}.heading`)}>
          <p>{t(`${key}.body`)}</p>
        </LegalSection>
      ))}
    </LegalArticle>
  );
}

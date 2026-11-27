import { getTranslations } from "next-intl/server";

export default async function RentalAgreementPage() {
  const t = await getTranslations("legal.rentalAgreement");

  return (
    <article className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">{t("title")}</h1>
      <p>{t("intro")}</p>

      <section>
        <h2 className="font-medium">{t("rentalPeriod.heading")}</h2>
        <p>{t("rentalPeriod.body")}</p>
      </section>

      <section>
        <h2 className="font-medium">{t("rentalFee.heading")}</h2>
        <p>{t("rentalFee.body")}</p>
      </section>

      <section>
        <h2 className="font-medium">{t("deposit.heading")}</h2>
        <p>{t("deposit.body")}</p>
      </section>

      <section>
        <h2 className="font-medium">{t("pickupReturnConfirmation.heading")}</h2>
        <p>{t("pickupReturnConfirmation.body")}</p>
      </section>

      <section>
        <h2 className="font-medium">{t("cancellationPolicy.heading")}</h2>
        <p>{t("cancellationPolicy.body")}</p>
      </section>

      <section>
        <h2 className="font-medium">{t("damagesDisputes.heading")}</h2>
        <p>{t("damagesDisputes.body")}</p>
      </section>

      <section>
        <h2 className="font-medium">{t("pilotStageFooter.heading")}</h2>
        <p>{t("pilotStageFooter.body")}</p>
      </section>
    </article>
  );
}

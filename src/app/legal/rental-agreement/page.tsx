import { getTranslations } from "next-intl/server";

export default async function RentalAgreementPage() {
  const t = await getTranslations("legal.rentalAgreement");

  return (
    <article className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="leading-relaxed text-foreground">{t("intro")}</p>
      </div>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-foreground">{t("rentalPeriod.heading")}</h2>
        <p className="leading-relaxed text-foreground">{t("rentalPeriod.body")}</p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-foreground">{t("rentalFee.heading")}</h2>
        <p className="leading-relaxed text-foreground">{t("rentalFee.body")}</p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-foreground">{t("deposit.heading")}</h2>
        <p className="leading-relaxed text-foreground">{t("deposit.body")}</p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-foreground">
          {t("pickupReturnConfirmation.heading")}
        </h2>
        <p className="leading-relaxed text-foreground">{t("pickupReturnConfirmation.body")}</p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-foreground">{t("cancellationPolicy.heading")}</h2>
        <p className="leading-relaxed text-foreground">{t("cancellationPolicy.body")}</p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-foreground">{t("damagesDisputes.heading")}</h2>
        <p className="leading-relaxed text-foreground">{t("damagesDisputes.body")}</p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-foreground">{t("pilotStageFooter.heading")}</h2>
        <p className="leading-relaxed text-foreground">{t("pilotStageFooter.body")}</p>
      </section>
    </article>
  );
}

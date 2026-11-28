import { getTranslations } from "next-intl/server";
import { Alert } from "@/components/ui/alert";
import { Container } from "@/components/ui/container";
import { LegalNav } from "./legal-nav";

// Shared nav so the two legal pages link to each other without duplicating a
// header. Narrow container keeps the prose at a comfortable ~70ch measure.
export default async function LegalLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations("legal.nav");
  return (
    <Container size="narrow" className="flex flex-col gap-8 py-8 sm:py-12">
      <LegalNav
        ariaLabel={t("ariaLabel")}
        termsLabel={t("terms")}
        rentalAgreementLabel={t("rentalAgreement")}
      />
      {/* Deliberately bilingual regardless of active locale — a pilot-stage disclaimer meant to
          read in both languages at once, not locale-driven chrome. Each line carries its own
          lang/dir so it reads correctly under either locale. */}
      <Alert tone="warning">
        <p lang="he" dir="rtl">
          מסמך זה הינו טיוטת תבנית לשלב הפיילוט ואינו מסמך משפטי סופי ולא נבדק על ידי עורך דין. הוא
          יוחלף במסמכים משפטיים מלאים לפני הפעלה בהיקף מעבר לפיילוט.
        </p>
        <p lang="en" dir="ltr" className="mt-2">
          This is a pilot-stage template, not lawyer-reviewed legal text. It will be replaced before
          operating beyond pilot volume.
        </p>
      </Alert>
      {children}
    </Container>
  );
}

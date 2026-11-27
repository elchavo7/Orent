import { getTranslations } from "next-intl/server";
import { LegalNav } from "./legal-nav";

// Shared nav so the two legal pages link to each other without duplicating a header.
export default async function LegalLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations("legal.nav");
  return (
    <main className="flex flex-1 flex-col items-center gap-6 px-6 py-16">
      <LegalNav
        ariaLabel={t("ariaLabel")}
        termsLabel={t("terms")}
        rentalAgreementLabel={t("rentalAgreement")}
      />
      {/* Deliberately bilingual regardless of active locale — a pilot-stage disclaimer meant to
          read in both languages at once, not locale-driven chrome. Left as-is. */}
      <div className="w-full max-w-[70ch] rounded-md border border-warning/30 bg-warning-muted p-4 text-sm text-warning">
        <p>
          מסמך זה הינו טיוטת תבנית לשלב הפיילוט ואינו מסמך משפטי סופי ולא נבדק על ידי עורך דין. הוא
          ישוחלף במסמכים משפטיים מלאים לפני הפעלה בהיקף מעבר לפיילוט.
        </p>
        <p className="mt-1">
          This is a pilot-stage template, not lawyer-reviewed legal text. It will be replaced before
          operating beyond pilot volume.
        </p>
      </div>
      <div className="flex w-full max-w-[70ch] flex-col gap-4">{children}</div>
    </main>
  );
}

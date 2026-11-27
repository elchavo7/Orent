import { getTranslations } from "next-intl/server";
import Link from "next/link";

// Shared nav so the two legal pages link to each other without duplicating a header.
export default async function LegalLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations("legal.nav");
  return (
    <main className="flex flex-1 flex-col items-center gap-6 p-16">
      <nav className="flex gap-4 text-sm underline">
        <Link href="/legal/terms">{t("terms")}</Link>
        <Link href="/legal/rental-agreement">{t("rentalAgreement")}</Link>
      </nav>
      {/* Deliberately bilingual regardless of active locale — a pilot-stage disclaimer meant to
          read in both languages at once, not locale-driven chrome. Left as-is. */}
      <div className="w-full max-w-2xl rounded border border-amber-400 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
        <p>
          מסמך זה הינו טיוטת תבנית לשלב הפיילוט ואינו מסמך משפטי סופי ולא נבדק על ידי עורך דין. הוא
          ישוחלף במסמכים משפטיים מלאים לפני הפעלה בהיקף מעבר לפיילוט.
        </p>
        <p className="mt-1">
          This is a pilot-stage template, not lawyer-reviewed legal text. It will be replaced before
          operating beyond pilot volume.
        </p>
      </div>
      <div className="flex w-full max-w-2xl flex-col gap-4">{children}</div>
    </main>
  );
}

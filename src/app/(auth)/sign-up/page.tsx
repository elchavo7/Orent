import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { SignUpForm } from "./sign-up-form";

export default async function SignUpPage() {
  const t = await getTranslations("auth.signUp");
  return (
    <main className="flex flex-1 flex-col items-center justify-center p-6 sm:p-16">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <h1 className="text-2xl font-semibold text-foreground">{t("title")}</h1>
        <div className="rounded-lg border border-border bg-surface p-6 shadow-sm">
          <SignUpForm />
        </div>
        <p className="text-center text-xs text-muted-foreground">
          {t.rich("consent", {
            terms: (chunks) => (
              <Link href="/legal/terms" className="text-accent underline">
                {chunks}
              </Link>
            ),
            agreement: (chunks) => (
              <Link href="/legal/rental-agreement" className="text-accent underline">
                {chunks}
              </Link>
            ),
          })}
        </p>
      </div>
    </main>
  );
}

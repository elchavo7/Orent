import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { SignUpForm } from "./sign-up-form";

export default async function SignUpPage() {
  const t = await getTranslations("auth.signUp");
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-16">
      <h1 className="text-2xl font-semibold">{t("title")}</h1>
      <SignUpForm />
      <p className="max-w-sm text-center text-xs text-zinc-500">
        {t.rich("consent", {
          terms: (chunks) => (
            <Link href="/legal/terms" className="underline">
              {chunks}
            </Link>
          ),
          agreement: (chunks) => (
            <Link href="/legal/rental-agreement" className="underline">
              {chunks}
            </Link>
          ),
        })}
      </p>
    </main>
  );
}

import { getTranslations } from "next-intl/server";
import { SignInForm } from "./sign-in-form";

export default async function SignInPage() {
  const t = await getTranslations("auth.signIn");
  return (
    <main className="flex flex-1 flex-col items-center justify-center p-6 sm:p-16">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <h1 className="text-2xl font-semibold text-foreground">{t("title")}</h1>
        <div className="rounded-lg border border-border bg-surface p-6 shadow-sm">
          <SignInForm />
        </div>
      </div>
    </main>
  );
}

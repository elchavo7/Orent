import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { AuthForm } from "../auth-form";
import { AuthShell } from "../auth-shell";
import { safeNext, withNext } from "../safe-next";

const linkClass =
  "font-medium text-foreground underline underline-offset-4 transition-colors duration-150 hover:text-accent";

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const next = safeNext(params.next);
  const t = await getTranslations("auth");

  const consent = t.rich("signUp.consent", {
    terms: (chunks) => (
      <Link href="/legal/terms" className={linkClass}>
        {chunks}
      </Link>
    ),
    agreement: (chunks) => (
      <Link href="/legal/rental-agreement" className={linkClass}>
        {chunks}
      </Link>
    ),
  });

  return (
    <AuthShell
      title={t("signUp.title")}
      subtitle={t("signUp.subtitle")}
      footer={
        <p>
          {t("haveAccount")}{" "}
          <Link href={withNext("/sign-in", next)} className={linkClass}>
            {t("signIn.title")}
          </Link>
        </p>
      }
    >
      <AuthForm mode="signUp" next={next} consent={consent} />
    </AuthShell>
  );
}

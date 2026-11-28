import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { AuthForm } from "../auth-form";
import { AuthShell } from "../auth-shell";
import { safeNext, withNext } from "../safe-next";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const next = safeNext(params.next);
  const t = await getTranslations("auth");

  return (
    <AuthShell
      title={t("signIn.title")}
      subtitle={t("signIn.subtitle")}
      footer={
        <p>
          {t("noAccount")}{" "}
          <Link
            href={withNext("/sign-up", next)}
            className="font-medium text-foreground underline underline-offset-4 transition-colors duration-150 hover:text-accent"
          >
            {t("signUp.title")}
          </Link>
        </p>
      }
    >
      {params.error === "auth_callback_failed" && (
        <Alert tone="danger" className="-mt-2">
          {t("callbackFailed")}
        </Alert>
      )}
      <AuthForm mode="signIn" next={next} />
    </AuthShell>
  );
}

"use client";

import { Loader2, MailCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ensureUserRow } from "@/lib/auth/ensure-user";
import { createClient } from "@/lib/supabase/client";
import { PasswordInput } from "./password-input";
import { DEFAULT_NEXT, withNext } from "./safe-next";

const MIN_PASSWORD = 6;

type FieldErrors = { email?: string; password?: string };

// Shared by /sign-in and /sign-up: Google first, "or" divider, then
// email/password. Supabase calls are unchanged from the original per-page
// forms; `next` is a pre-validated same-origin path (see safe-next.ts).
export function AuthForm({
  mode,
  next,
  consent,
}: {
  mode: "signIn" | "signUp";
  next: string | null;
  /** Sign-up only: rich consent line rendered under the submit button. */
  consent?: React.ReactNode;
}) {
  const t = useTranslations("auth");
  const router = useRouter();
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [confirmSent, setConfirmSent] = useState(false);

  const idPrefix = mode === "signIn" ? "signin" : "signup";
  const callbackUrl = () => `${window.location.origin}${withNext("/auth/callback", next)}`;

  function validate(): FieldErrors {
    const errors: FieldErrors = {};
    if (!email.trim()) errors.email = t("errors.emailRequired");
    else if (emailRef.current?.validity.typeMismatch) errors.email = t("errors.emailInvalid");
    if (!password) errors.password = t("errors.passwordRequired");
    else if (mode === "signUp" && password.length < MIN_PASSWORD) {
      errors.password = t("errors.passwordTooShort", { min: MIN_PASSWORD });
    }
    return errors;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const errors = validate();
    setFieldErrors(errors);
    if (errors.email) return emailRef.current?.focus();
    if (errors.password) return passwordRef.current?.focus();

    setLoading(true);
    const supabase = createClient();

    if (mode === "signIn") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setLoading(false);
        setError(error.message);
        return;
      }
      await ensureUserRow();
      router.push(next ?? DEFAULT_NEXT);
      router.refresh();
      return;
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: callbackUrl() },
    });
    if (error) {
      setLoading(false);
      setError(error.message);
      return;
    }
    if (data.session) {
      await ensureUserRow();
      router.push(next ?? DEFAULT_NEXT);
      router.refresh();
    } else {
      setLoading(false);
      setConfirmSent(true);
    }
  }

  async function handleGoogle() {
    setError(null);
    setGoogleLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callbackUrl() },
    });
    // On success the browser navigates away; only an error lands here.
    if (error) {
      setGoogleLoading(false);
      setError(error.message);
    }
  }

  if (confirmSent) {
    return (
      <Alert tone="success" icon={MailCheck} title={t("signUp.confirmEmailTitle")}>
        <p>{t("signUp.confirmEmailNotice")}</p>
        <p className="mt-1 font-medium" dir="ltr">
          {email}
        </p>
      </Alert>
    );
  }

  const busy = loading || googleLoading;
  const errorId = `${idPrefix}-form-error`;

  return (
    <div className="flex flex-col gap-6">
      <Button variant="secondary" size="lg" className="w-full" onClick={handleGoogle} disabled={busy}>
        {googleLoading ? (
          <Loader2 className="size-5 animate-spin" strokeWidth={1.5} aria-hidden />
        ) : (
          <GoogleMark />
        )}
        {t("googleButton")}
      </Button>

      <div className="flex items-center gap-4 text-sm text-muted-foreground">
        <span className="h-px flex-1 bg-border" aria-hidden />
        {t("or")}
        <span className="h-px flex-1 bg-border" aria-hidden />
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5" aria-busy={loading}>
        <Field label={t("emailLabel")} htmlFor={`${idPrefix}-email`} error={fieldErrors.email}>
          <Input
            ref={emailRef}
            type="email"
            dir="ltr"
            className="rtl:text-end"
            autoComplete="email"
            inputMode="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-describedby={error ? errorId : undefined}
          />
        </Field>
        <Field
          label={t("passwordLabel")}
          htmlFor={`${idPrefix}-password`}
          hint={mode === "signUp" ? t("passwordHint", { min: MIN_PASSWORD }) : undefined}
          error={fieldErrors.password}
        >
          <PasswordInput
            ref={passwordRef}
            autoComplete={mode === "signIn" ? "current-password" : "new-password"}
            required
            minLength={mode === "signUp" ? MIN_PASSWORD : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-describedby={error ? errorId : undefined}
          />
        </Field>

        {error && (
          <div id={errorId}>
            <Alert tone="danger">{error}</Alert>
          </div>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {loading && <Loader2 className="size-5 animate-spin" strokeWidth={1.5} aria-hidden />}
          {loading ? t(`${mode}.submitPending`) : t(`${mode}.submit`)}
        </Button>

        {consent && <p className="text-center text-xs leading-5 text-muted-foreground">{consent}</p>}
      </form>
    </div>
  );
}

// Google's "G" mark — identifies the provider at a glance (not decoration).
function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.63h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.8Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.29 14.29a7.2 7.2 0 0 1 0-4.58v-3.1H1.28a12 12 0 0 0 0 10.78l4.01-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44A11.5 11.5 0 0 0 12 0 12 12 0 0 0 1.28 6.61l4.01 3.1C6.23 6.88 8.88 4.77 12 4.77Z"
      />
    </svg>
  );
}

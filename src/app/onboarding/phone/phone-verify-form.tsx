"use client";

import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { DEFAULT_NEXT } from "@/app/(auth)/safe-next";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { confirmPhoneVerified } from "./actions";

const RESEND_COOLDOWN_S = 30;

// Note: uses updateUser({ phone }) + verifyOtp({ type: "phone_change" }),
// not signInWithOtp — see report for why (signInWithOtp signs in/up a
// separate phone-identity user instead of attaching the phone number to
// the already-signed-in email account). "Resend" re-runs the exact same
// updateUser({ phone }) call; "Change number" only returns to stage 1.
export function PhoneVerifyForm({ next }: { next: string | null }) {
  const t = useTranslations("onboardingPhone");
  const router = useRouter();
  const codeRef = useRef<HTMLInputElement>(null);
  const [phone, setPhone] = useState("");
  const [token, setToken] = useState("");
  const [stage, setStage] = useState<"enter-phone" | "enter-code">("enter-phone");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [resent, setResent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  useEffect(() => {
    if (stage === "enter-code") codeRef.current?.focus();
  }, [stage]);

  async function requestCode() {
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ phone });
    if (error) {
      setError(error.message);
      return false;
    }
    setCooldown(RESEND_COOLDOWN_S);
    return true;
  }

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const ok = await requestCode();
    setLoading(false);
    if (ok) {
      setResent(false);
      setStage("enter-code");
    }
  }

  async function resendCode() {
    setResending(true);
    setError(null);
    setResent(false);
    const ok = await requestCode();
    setResending(false);
    if (ok) {
      setResent(true);
      setToken("");
      codeRef.current?.focus();
    }
  }

  async function verifyCode(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResent(false);
    const supabase = createClient();
    const { error } = await supabase.auth.verifyOtp({
      phone,
      token,
      type: "phone_change",
    });
    if (error) {
      setLoading(false);
      setError(error.message);
      return;
    }

    const result = await confirmPhoneVerified();
    if (!result.ok) {
      setLoading(false);
      setError(result.error);
      return;
    }
    // Keep the button in its pending state through the navigation.
    router.push(next ?? DEFAULT_NEXT);
    router.refresh();
  }

  if (stage === "enter-phone") {
    return (
      <form onSubmit={sendCode} className="flex flex-col gap-5" aria-busy={loading}>
        <Field
          label={t("phoneLabel")}
          htmlFor="phone-number"
          hint={t("phoneHint")}
          error={error}
        >
          <Input
            type="tel"
            dir="ltr"
            className="tabular-nums rtl:text-end"
            autoComplete="tel"
            inputMode="tel"
            required
            placeholder={t("phonePlaceholder")}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </Field>
        <Button type="submit" size="lg" className="w-full" disabled={loading}>
          {loading && <Loader2 className="size-5 animate-spin" strokeWidth={1.5} aria-hidden />}
          {loading ? t("sendCodePending") : t("sendCode")}
        </Button>
      </form>
    );
  }

  return (
    <form onSubmit={verifyCode} className="flex flex-col gap-5" aria-busy={loading}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
        <p className="text-muted-foreground">
          {t.rich("codeSentTo", {
            phone,
            num: (chunks) => (
              <span dir="ltr" className="font-medium text-foreground tabular-nums">
                {chunks}
              </span>
            ),
          })}
        </p>
        <Button
          variant="link"
          className="text-sm"
          disabled={loading || resending}
          onClick={() => {
            setStage("enter-phone");
            setToken("");
            setError(null);
            setResent(false);
          }}
        >
          {t("changeNumber")}
        </Button>
      </div>

      <Field label={t("codeLabel")} htmlFor="phone-code" error={error}>
        <Input
          ref={codeRef}
          type="text"
          dir="ltr"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={10}
          required
          className="h-14 text-center text-2xl font-medium tracking-[0.4em] tabular-nums"
          value={token}
          onChange={(e) => setToken(e.target.value.replace(/\D/g, ""))}
        />
      </Field>

      {resent && <Alert tone="success">{t("codeResent")}</Alert>}

      <Button type="submit" size="lg" className="w-full" disabled={loading || !token}>
        {loading && <Loader2 className="size-5 animate-spin" strokeWidth={1.5} aria-hidden />}
        {loading ? t("verifyPending") : t("verify")}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        {t("noCode")}{" "}
        <Button
          variant="link"
          className="text-sm"
          onClick={resendCode}
          disabled={cooldown > 0 || resending || loading}
        >
          {resending
            ? t("resendPending")
            : cooldown > 0
              ? t("resendIn", { seconds: cooldown })
              : t("resend")}
        </Button>
      </p>
    </form>
  );
}

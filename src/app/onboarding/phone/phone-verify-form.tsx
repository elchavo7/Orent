"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { confirmPhoneVerified } from "./actions";

// Note: uses updateUser({ phone }) + verifyOtp({ type: "phone_change" }),
// not signInWithOtp — see report for why (signInWithOtp signs in/up a
// separate phone-identity user instead of attaching the phone number to
// the already-signed-in email account).
export function PhoneVerifyForm() {
  const t = useTranslations("onboardingPhone");
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [token, setToken] = useState("");
  const [stage, setStage] = useState<"enter-phone" | "enter-code">(
    "enter-phone",
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ phone });
    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    setStage("enter-code");
  }

  async function verifyCode(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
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
    setLoading(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.push("/account");
    router.refresh();
  }

  if (stage === "enter-phone") {
    return (
      <form onSubmit={sendCode} className="flex w-full flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="phone-number">{t("phoneLabel")}</Label>
          <Input
            id="phone-number"
            type="tel"
            autoComplete="tel"
            required
            placeholder={t("phonePlaceholder")}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>
        <FieldError>{error}</FieldError>
        <Button type="submit" disabled={loading}>
          {loading ? t("sendCodePending") : t("sendCode")}
        </Button>
      </form>
    );
  }

  return (
    <form onSubmit={verifyCode} className="flex w-full flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        {t("codeSentTo", { phone })}
      </p>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="phone-code">{t("codeLabel")}</Label>
        <Input
          id="phone-code"
          type="text"
          autoComplete="one-time-code"
          required
          value={token}
          onChange={(e) => setToken(e.target.value)}
        />
      </div>
      <FieldError>{error}</FieldError>
      <Button type="submit" disabled={loading}>
        {loading ? t("verifyPending") : t("verify")}
      </Button>
    </form>
  );
}

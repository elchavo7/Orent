"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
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
      <form
        onSubmit={sendCode}
        className="flex w-full max-w-sm flex-col gap-3"
      >
        <input
          type="tel"
          required
          placeholder="+972501234567"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="rounded border border-zinc-300 px-3 py-2 dark:border-zinc-700"
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="rounded bg-zinc-900 px-3 py-2 text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
        >
          {t("sendCode")}
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={verifyCode} className="flex w-full max-w-sm flex-col gap-3">
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        {t("codeSentTo", { phone })}
      </p>
      <input
        type="text"
        required
        placeholder={t("codePlaceholder")}
        value={token}
        onChange={(e) => setToken(e.target.value)}
        className="rounded border border-zinc-300 px-3 py-2 dark:border-zinc-700"
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="rounded bg-zinc-900 px-3 py-2 text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {t("verify")}
      </button>
    </form>
  );
}

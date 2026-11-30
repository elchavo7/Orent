"use client";

import { clsx } from "clsx";
import { CircleCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { updateSettings } from "./actions";

type Props = {
  commissionRate: string;
  cancellationCutoffHours: number;
  claimWindowHours: number;
  listingModerationEnabled: boolean;
  paymentMode: string;
  phoneVerificationRequired: boolean;
};

// Visual grouping only — same fields, same validation, same server action.
// Grouped so the admin reads "money/timing" as one decision, the moderation
// toggle as another, and payment mode (with its stub warning) as a third.
function FieldGroup({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <Card as="section" padding="lg" className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-semibold text-foreground">{title}</h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </Card>
  );
}

function SwitchRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-6">
      <span className="flex flex-col gap-1">
        <span className="text-base font-medium text-foreground">{label}</span>
        <span className="text-sm text-muted-foreground">{hint}</span>
      </span>
      {/* Switch: a real checkbox (sr-only) driving the visual track. */}
      <span className="relative inline-flex h-8 w-12 shrink-0 items-center">
        <input
          type="checkbox"
          role="switch"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <span className="h-8 w-12 rounded-full bg-border-strong transition-colors duration-200 peer-checked:bg-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-foreground" />
        <span
          className={clsx(
            "absolute start-1 top-1 h-6 w-6 rounded-full bg-surface shadow-card transition-transform duration-200 ease-out",
            "ltr:peer-checked:translate-x-4 rtl:peer-checked:-translate-x-4",
          )}
        />
      </span>
    </label>
  );
}

export function SettingsForm(initial: Props) {
  const t = useTranslations("admin.settings");
  const router = useRouter();
  const [commissionRate, setCommissionRate] = useState(initial.commissionRate);
  const [cancellationCutoffHours, setCancellationCutoffHours] = useState(
    String(initial.cancellationCutoffHours),
  );
  const [claimWindowHours, setClaimWindowHours] = useState(String(initial.claimWindowHours));
  const [listingModerationEnabled, setListingModerationEnabled] = useState(
    initial.listingModerationEnabled,
  );
  const [paymentMode, setPaymentMode] = useState(initial.paymentMode);
  const [phoneVerificationRequired, setPhoneVerificationRequired] = useState(
    initial.phoneVerificationRequired,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSaved(false);
    const result = await updateSettings({
      commissionRate,
      cancellationCutoffHours: Number(cancellationCutoffHours),
      claimWindowHours: Number(claimWindowHours),
      listingModerationEnabled,
      paymentMode: paymentMode as "mock" | "live",
      phoneVerificationRequired,
    });
    setLoading(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setSaved(true);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full max-w-2xl flex-col gap-6">
      <FieldGroup title={t("groups.money.title")} description={t("groups.money.description")}>
        <Field label={t("commissionRate")} htmlFor="commissionRate">
          <Input
            type="number"
            min={0}
            max={100}
            step="0.01"
            dir="ltr"
            className="tabular-nums sm:max-w-48"
            value={commissionRate}
            onChange={(e) => setCommissionRate(e.target.value)}
          />
        </Field>
        <Field
          label={t("cancellationCutoffHours")}
          htmlFor="cancellationCutoffHours"
          hint={t("cancellationCutoffHint")}
        >
          <Input
            type="number"
            min={0}
            dir="ltr"
            className="tabular-nums sm:max-w-48"
            value={cancellationCutoffHours}
            onChange={(e) => setCancellationCutoffHours(e.target.value)}
          />
        </Field>
        <Field label={t("claimWindowHours")} htmlFor="claimWindowHours" hint={t("claimWindowHint")}>
          <Input
            type="number"
            min={0}
            dir="ltr"
            className="tabular-nums sm:max-w-48"
            value={claimWindowHours}
            onChange={(e) => setClaimWindowHours(e.target.value)}
          />
        </Field>
      </FieldGroup>

      <FieldGroup title={t("groups.moderation.title")}>
        <SwitchRow
          label={t("moderationToggle")}
          hint={t("moderationHint")}
          checked={listingModerationEnabled}
          onChange={setListingModerationEnabled}
        />
      </FieldGroup>

      <FieldGroup title={t("groups.verification.title")}>
        <SwitchRow
          label={t("phoneVerificationToggle")}
          hint={t("phoneVerificationHint")}
          checked={phoneVerificationRequired}
          onChange={setPhoneVerificationRequired}
        />
      </FieldGroup>

      <FieldGroup title={t("groups.payments.title")}>
        <Field
          label={
            <span className="inline-flex items-center gap-2">
              {t("paymentMode")}
              {paymentMode === "live" && <Badge tone="warning">{t("stubBadge")}</Badge>}
            </span>
          }
          htmlFor="paymentMode"
        >
          <Select
            className="sm:max-w-72"
            value={paymentMode}
            onChange={(e) => setPaymentMode(e.target.value)}
          >
            <option value="mock">{t("paymentModeMock")}</option>
            <option value="live">{t("paymentModeLive")}</option>
          </Select>
        </Field>
        {paymentMode === "live" && <Alert tone="warning">{t("liveWarning")}</Alert>}
      </FieldGroup>

      <div className="sticky bottom-0 -mx-6 flex flex-wrap items-center gap-4 border-t border-border bg-background px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:mx-0 sm:px-0">
        <Button type="submit" size="lg" disabled={loading}>
          {t("save")}
        </Button>
        {loading && <p className="text-sm text-muted-foreground">{t("saving")}</p>}
        {saved && !loading && (
          <p role="status" className="flex items-center gap-1.5 text-sm text-success">
            <CircleCheck size={16} strokeWidth={1.5} aria-hidden />
            {t("saved")}
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    </form>
  );
}

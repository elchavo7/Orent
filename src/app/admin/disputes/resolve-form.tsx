"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { formatShekels } from "@/lib/format";
import { resolveDispute } from "./actions";

export function ResolveForm({
  bookingId,
  rentalFee,
  depositAmount,
  commissionRateSnapshot,
}: {
  bookingId: string;
  rentalFee: string;
  depositAmount: string;
  commissionRateSnapshot: string | null;
}) {
  const t = useTranslations("admin.disputes.resolve");
  const router = useRouter();
  const [capture, setCapture] = useState("0");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const captureAmountCents = Math.round(Number(capture) * 100);
    const result = await resolveDispute(bookingId, captureAmountCents);
    setLoading(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  const money = [
    { label: t("rentalFee"), value: formatShekels(rentalFee) },
    { label: t("deposit"), value: formatShekels(depositAmount) },
    {
      label: t("commission"),
      value: commissionRateSnapshot !== null ? `${commissionRateSnapshot}%` : "—",
    },
  ];

  return (
    <div className="flex flex-col gap-4 border-t border-border pt-5">
      {/* Money context, shown before the admin types a capture amount. */}
      <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-border bg-border">
        {money.map((m) => (
          <div key={m.label} className="flex flex-col gap-1 bg-surface-muted p-3">
            <dt className="text-xs text-muted-foreground">{m.label}</dt>
            <dd className="text-base font-semibold tabular-nums text-foreground">
              {m.value}
            </dd>
          </div>
        ))}
      </dl>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <Field
          label={t("captureLabel")}
          htmlFor={`capture-${bookingId}`}
          hint={t("captureHint", { max: formatShekels(depositAmount) })}
          className="sm:w-64"
        >
          <Input
            type="number"
            min={0}
            max={depositAmount}
            step="0.01"
            dir="ltr"
            className="tabular-nums"
            value={capture}
            onChange={(e) => setCapture(e.target.value)}
          />
        </Field>
        <Button type="submit" size="lg" disabled={loading} className="sm:mb-7">
          {loading ? t("saving") : t("submit")}
        </Button>
      </form>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

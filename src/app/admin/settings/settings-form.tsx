"use client";

import { clsx } from "clsx";
import { AlertTriangle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { updateSettings } from "./actions";

type Props = {
  commissionRate: string;
  cancellationCutoffHours: number;
  claimWindowHours: number;
  listingModerationEnabled: boolean;
  paymentMode: string;
};

// Visual grouping only — same three fields, same validation, same server
// action as before. Grouped so the admin reads "money/timing" as one
// decision, the moderation toggle as another, and payment mode (with its
// stub warning) as a third.
function FieldGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-md border border-border bg-surface p-4">
      <h2 className="text-sm font-medium text-muted-foreground">{title}</h2>
      {children}
    </section>
  );
}

export function SettingsForm(initial: Props) {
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
    <form onSubmit={handleSubmit} className="flex w-full flex-col gap-4">
      <FieldGroup title="עמלה ותזמונים">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="commissionRate">עמלת פלטפורמה (%)</Label>
          <Input
            id="commissionRate"
            type="number"
            min={0}
            max={100}
            step="0.01"
            value={commissionRate}
            onChange={(e) => setCommissionRate(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cancellationCutoffHours">חלון ביטול (שעות לפני תחילת ההשכרה)</Label>
          <Input
            id="cancellationCutoffHours"
            type="number"
            min={0}
            value={cancellationCutoffHours}
            onChange={(e) => setCancellationCutoffHours(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="claimWindowHours">חלון הגשת תביעת נזק (שעות מההחזרה)</Label>
          <Input
            id="claimWindowHours"
            type="number"
            min={0}
            value={claimWindowHours}
            onChange={(e) => setClaimWindowHours(e.target.value)}
          />
        </div>
      </FieldGroup>

      <FieldGroup title="מודרציית מודעות">
        <label className="flex items-center justify-between gap-3">
          <span className="text-sm text-foreground">אישור מודעות לפני פרסום</span>
          <span className="relative inline-flex h-6 w-11 shrink-0 items-center">
            <input
              type="checkbox"
              checked={listingModerationEnabled}
              onChange={(e) => setListingModerationEnabled(e.target.checked)}
              className="peer sr-only"
            />
            <span className="h-6 w-11 rounded-full bg-surface-muted transition-colors peer-checked:bg-accent" />
            <span
              className={clsx(
                "absolute top-1 left-1 h-4 w-4 rounded-full bg-surface shadow-sm transition-transform",
                "peer-checked:translate-x-5 peer-checked:rtl:-translate-x-5",
              )}
            />
          </span>
        </label>
      </FieldGroup>

      <FieldGroup title="תשלומים">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <Label htmlFor="paymentMode">מצב תשלומים</Label>
            {paymentMode === "live" && <Badge tone="warning">stub</Badge>}
          </div>
          <Select
            id="paymentMode"
            value={paymentMode}
            onChange={(e) => setPaymentMode(e.target.value)}
          >
            <option value="mock">מדומה (mock)</option>
            <option value="live">אמיתי (live)</option>
          </Select>
        </div>
        {paymentMode === "live" && (
          <div className="flex items-start gap-2 rounded-md border border-warning/30 bg-warning-muted p-3 text-sm text-warning">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
            <p>
              מצב תשלומים אמיתי (live) עדיין לא מחובר בפועל ל-Tranzila — המימוש הנוכחי הוא stub, עד
              לאישור מנגנון התשלום מול הספק.
            </p>
          </div>
        )}
      </FieldGroup>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={loading}>
          {loading ? "שומר…" : "שמור"}
        </Button>
        {saved && <p className="text-sm text-success">נשמר.</p>}
        {error && <p className="text-sm text-danger">{error}</p>}
      </div>
    </form>
  );
}

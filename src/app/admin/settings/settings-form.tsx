"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { updateSettings } from "./actions";

type Props = {
  commissionRate: string;
  cancellationCutoffHours: number;
  claimWindowHours: number;
  listingModerationEnabled: boolean;
  paymentMode: string;
};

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
    <form onSubmit={handleSubmit} className="flex w-full max-w-md flex-col gap-4">
      <label className="flex flex-col text-sm">
        עמלת פלטפורמה (%)
        <input
          type="number"
          min={0}
          max={100}
          step="0.01"
          value={commissionRate}
          onChange={(e) => setCommissionRate(e.target.value)}
          className="rounded border border-zinc-300 px-2 py-1 dark:border-zinc-700"
        />
      </label>
      <label className="flex flex-col text-sm">
        חלון ביטול (שעות לפני תחילת ההשכרה)
        <input
          type="number"
          min={0}
          value={cancellationCutoffHours}
          onChange={(e) => setCancellationCutoffHours(e.target.value)}
          className="rounded border border-zinc-300 px-2 py-1 dark:border-zinc-700"
        />
      </label>
      <label className="flex flex-col text-sm">
        חלון הגשת תביעת נזק (שעות מההחזרה)
        <input
          type="number"
          min={0}
          value={claimWindowHours}
          onChange={(e) => setClaimWindowHours(e.target.value)}
          className="rounded border border-zinc-300 px-2 py-1 dark:border-zinc-700"
        />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={listingModerationEnabled}
          onChange={(e) => setListingModerationEnabled(e.target.checked)}
        />
        אישור מודעות לפני פרסום
      </label>
      <label className="flex flex-col text-sm">
        מצב תשלומים
        <select
          value={paymentMode}
          onChange={(e) => setPaymentMode(e.target.value)}
          className="rounded border border-zinc-300 px-2 py-1 dark:border-zinc-700"
        >
          <option value="mock">מדומה (mock)</option>
          <option value="live">אמיתי (live)</option>
        </select>
      </label>
      <button
        type="submit"
        disabled={loading}
        className="rounded bg-zinc-900 px-3 py-2 text-sm text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
      >
        שמור
      </button>
      {saved && <p className="text-sm text-green-600">נשמר.</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </form>
  );
}

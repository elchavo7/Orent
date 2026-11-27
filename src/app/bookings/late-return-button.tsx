"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { flagLateReturn } from "./actions";

export function LateReturnButton({ bookingId }: { bookingId: string }) {
  const t = useTranslations("bookings.lateReturn");
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handle() {
    const notes = window.prompt(t("prompt"));
    if (notes === null) return; // cancelled
    setLoading(true);
    setError(null);
    const result = await flagLateReturn(bookingId, notes || undefined);
    setLoading(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  return (
    <div className="mt-2 flex flex-col gap-2">
      <button
        onClick={handle}
        disabled={loading}
        className="rounded border border-amber-400 px-3 py-2 text-sm text-amber-700 disabled:opacity-50 dark:border-amber-600 dark:text-amber-400"
      >
        {t("button")}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}

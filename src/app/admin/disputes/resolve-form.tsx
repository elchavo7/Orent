"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { resolveDispute } from "./actions";

export function ResolveForm({
  bookingId,
  depositAmount,
}: {
  bookingId: string;
  depositAmount: string;
}) {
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

  return (
    <form onSubmit={handleSubmit} className="mt-2 flex items-end gap-2">
      <label className="flex flex-col text-sm">
        סכום לתפיסה מהפיקדון (₪, מקסימום {depositAmount})
        <input
          type="number"
          min={0}
          max={depositAmount}
          step="0.01"
          value={capture}
          onChange={(e) => setCapture(e.target.value)}
          className="rounded border border-zinc-300 px-2 py-1 dark:border-zinc-700"
        />
      </label>
      <button
        type="submit"
        disabled={loading}
        className="rounded bg-zinc-900 px-3 py-2 text-sm text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
      >
        אשר החלטה
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </form>
  );
}

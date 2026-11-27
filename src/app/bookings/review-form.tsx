"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { submitReview } from "./review-actions";

// Shown on a `completed` booking the current user hasn't reviewed yet —
// rating 1-5 + optional comment about the other party.
export function ReviewForm({ bookingId }: { bookingId: string }) {
  const t = useTranslations("bookings.review");
  const router = useRouter();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const result = await submitReview(bookingId, rating, comment);
    setLoading(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="mt-2 flex flex-col gap-2">
      <select
        value={rating}
        onChange={(e) => setRating(Number(e.target.value))}
        className="rounded border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-700"
      >
        {[5, 4, 3, 2, 1].map((n) => (
          <option key={n} value={n}>
            {"★".repeat(n)}
          </option>
        ))}
      </select>
      <textarea
        placeholder={t("commentPlaceholder")}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        className="rounded border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-700"
      />
      <button
        type="submit"
        disabled={loading}
        className="rounded bg-zinc-900 px-3 py-2 text-sm text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {t("submit")}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </form>
  );
}

"use client";

import { clsx } from "clsx";
import { Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { FieldError, Label, Textarea } from "@/components/ui/input";
import { submitReview } from "./review-actions";

// Clickable 1-5 star picker — reuses the same filled/outline star look as
// the read-only `RatingStars` display component, just interactive. A real
// radio-group semantics (not a <select> of "★" text) so keyboard/
// screen-reader users get a proper rating control.
function StarPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const t = useTranslations("bookings.review");
  return (
    <div role="radiogroup" aria-label={t("ratingLabel")} className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={t("starLabel", { n })}
          onClick={() => onChange(n)}
          className="rounded-sm p-0.5 transition-colors hover:bg-surface-muted"
        >
          <Star
            size={22}
            strokeWidth={1.5}
            className={clsx(n <= value ? "fill-accent text-accent" : "fill-none text-border")}
          />
        </button>
      ))}
    </div>
  );
}

// Shown on a `completed` booking the current user hasn't reviewed yet —
// rating 1-5 + optional comment about the other party.
export function ReviewForm({ bookingId }: { bookingId: string }) {
  const t = useTranslations("bookings.review");
  const router = useRouter();
  const commentId = useId();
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
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <Label>{t("ratingLabel")}</Label>
        <StarPicker value={rating} onChange={setRating} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={commentId}>{t("commentLabel")}</Label>
        <Textarea
          id={commentId}
          placeholder={t("commentPlaceholder")}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
      </div>
      <Button type="submit" variant="primary" disabled={loading} className="self-start">
        {t("submit")}
      </Button>
      <FieldError>{error}</FieldError>
    </form>
  );
}

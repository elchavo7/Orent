"use client";

import { clsx } from "clsx";
import { Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { Label, Textarea } from "@/components/ui/input";
import { ActionDialog } from "./action-dialog";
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
          className="flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-surface-muted"
        >
          <Star
            size={28}
            strokeWidth={1.5}
            aria-hidden
            className={clsx(n <= value ? "fill-accent text-accent" : "fill-none text-border-strong")}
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
  const commentId = useId();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  return (
    <ActionDialog
      triggerLabel={t("trigger")}
      triggerVariant="primary"
      title={t("dialogTitle")}
      description={t("dialogBody")}
      submitLabel={t("submit")}
      onOpen={() => {
        setRating(5);
        setComment("");
      }}
      onSubmit={async () => {
        const result = await submitReview(bookingId, rating, comment);
        return result.ok ? null : result.error;
      }}
    >
      <div className="flex flex-col gap-2">
        <Label>{t("ratingLabel")}</Label>
        <StarPicker value={rating} onChange={setRating} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={commentId}>{t("commentLabel")}</Label>
        <Textarea
          id={commentId}
          placeholder={t("commentPlaceholder")}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
      </div>
    </ActionDialog>
  );
}

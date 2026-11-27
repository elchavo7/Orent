"use client";

import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { requestBooking } from "./booking-actions";

export function RequestBookingForm({ listingId }: { listingId: string }) {
  const t = useTranslations("bookingRequest");
  const router = useRouter();
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const result = await requestBooking({ listingId, startDate, endDate });
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setSuccess(true);
    router.refresh();
  }

  if (success) {
    return (
      <p className="text-sm text-success">
        {t.rich("success", {
          link: (chunks) => (
            <a href="/bookings" className="underline">
              {chunks}
            </a>
          ),
        })}
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full flex-col gap-3">
      <h2 className="text-sm font-semibold text-foreground">{t("heading")}</h2>
      <div className="flex flex-col gap-1">
        <Label htmlFor="booking-start-date">{t("startDateLabel")}</Label>
        <Input
          id="booking-start-date"
          type="date"
          required
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
        />
      </div>
      <div className="flex flex-col gap-1">
        <Label htmlFor="booking-end-date">{t("endDateLabel")}</Label>
        <Input
          id="booking-end-date"
          type="date"
          required
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
        />
      </div>
      <FieldError>{error}</FieldError>
      <Button type="submit" disabled={submitting}>
        {submitting && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />}
        {t("submit")}
      </Button>
    </form>
  );
}

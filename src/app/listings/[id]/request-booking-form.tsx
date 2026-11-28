"use client";

import { clsx } from "clsx";
import { CircleCheck, Loader2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, type ReactNode } from "react";
import { Button, buttonClassName } from "@/components/ui/button";
import { FieldError } from "@/components/ui/input";
import { formatDateRange, formatPrice, formatShekels } from "@/lib/format";
import { computeRentalDays } from "@/lib/rental-days";
import { requestBooking } from "./booking-actions";

// Booking request form with a live price preview. The preview uses the same
// pure computeRentalDays the server action uses, but the server stays the
// source of truth: it recomputes the fee from the stored listing on submit.
export function RequestBookingForm({
  listingId,
  pricePerDay,
  minRentalDays,
  depositAmount,
  today,
}: {
  listingId: string;
  pricePerDay: string;
  minRentalDays: number;
  depositAmount: string;
  /** YYYY-MM-DD in Israel time — UI-only `min` for the date inputs. */
  today: string;
}) {
  const t = useTranslations("bookingRequest");
  const locale = useLocale();
  const router = useRouter();
  const id = useId();
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const hasRange = Boolean(startDate && endDate) && endDate >= startDate;
  const days = hasRange
    ? computeRentalDays(startDate, endDate, minRentalDays)
    : 0;
  const rawDays = hasRange ? computeRentalDays(startDate, endDate, 1) : 0;
  const rentalFee = Number(pricePerDay) * days;
  const deposit = Number(depositAmount);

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
      <div role="status" className="flex animate-fade-in flex-col gap-5">
        <div className="flex flex-col items-start gap-3">
          <CircleCheck
            size={32}
            strokeWidth={1.5}
            aria-hidden
            className="text-success"
          />
          <div className="flex flex-col gap-1">
            <p className="text-lg font-semibold text-foreground">
              {t("successTitle")}
            </p>
            <p className="text-sm text-muted-foreground">{t("successBody")}</p>
          </div>
        </div>
        <dl className="flex flex-col gap-2 rounded-xl bg-surface-muted p-4 text-sm">
          <SummaryRow label={t("datesLabel")}>
            {formatDateRange(startDate, endDate, locale)}
          </SummaryRow>
          <SummaryRow label={t("total")}>{formatShekels(rentalFee)}</SummaryRow>
        </dl>
        <div className="flex flex-col gap-2">
          <Link
            href="/bookings"
            className={buttonClassName("primary", "w-full", "lg")}
          >
            {t("viewBookings")}
          </Link>
          <Link
            href="/listings"
            className={buttonClassName("ghost", "w-full", "lg")}
          >
            {t("keepBrowsing")}
          </Link>
        </div>
      </div>
    );
  }

  const startId = `${id}-start`;
  const endId = `${id}-end`;
  const errorId = `${id}-error`;

  return (
    <form
      onSubmit={handleSubmit}
      className="flex w-full flex-col gap-4"
      aria-describedby={error ? errorId : undefined}
    >
      <fieldset className="grid grid-cols-2 overflow-hidden rounded-lg border border-border-strong">
        <legend className="sr-only">{t("heading")}</legend>
        <DateCell
          id={startId}
          label={t("startDateLabel")}
          className="border-e border-border-strong"
        >
          <input
            id={startId}
            type="date"
            required
            min={today}
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-invalid={error ? true : undefined}
            className={dateInput}
          />
        </DateCell>
        <DateCell id={endId} label={t("endDateLabel")}>
          <input
            id={endId}
            type="date"
            required
            min={startDate || today}
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            aria-invalid={error ? true : undefined}
            className={dateInput}
          />
        </DateCell>
      </fieldset>

      <div id={errorId}>
        <FieldError>{error}</FieldError>
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={submitting}>
        {submitting && (
          <Loader2
            className="h-4 w-4 animate-spin"
            strokeWidth={1.5}
            aria-hidden
          />
        )}
        {t("submit")}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        {t("noChargeYet")}
      </p>

      {hasRange && (
        <dl
          className="flex animate-fade-in flex-col gap-3 text-[0.9375rem]"
          aria-live="polite"
        >
          <SummaryRow
            label={t("summaryDays", { price: formatPrice(pricePerDay), days })}
          >
            {formatShekels(rentalFee)}
          </SummaryRow>
          {rawDays < minRentalDays && (
            <p className="-mt-1 text-sm text-muted-foreground">
              {t("minApplied", { days: minRentalDays })}
            </p>
          )}
          {deposit > 0 && (
            <SummaryRow label={t("depositHold")}>
              {formatShekels(deposit)}
            </SummaryRow>
          )}
          <div className="border-t border-border pt-3">
            <SummaryRow label={t("total")} strong>
              {formatShekels(rentalFee)}
            </SummaryRow>
          </div>
        </dl>
      )}
    </form>
  );
}

const dateInput =
  "w-full min-w-0 border-0 bg-transparent p-0 text-sm text-foreground focus:outline-none focus-visible:outline-none!";

function DateCell({
  id,
  label,
  className,
  children,
}: {
  id: string;
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={clsx(
        "flex flex-col gap-1 px-3 py-2.5 transition-shadow focus-within:relative focus-within:z-10 focus-within:rounded-lg focus-within:shadow-[inset_0_0_0_2px_var(--color-foreground)]",
        className,
      )}
    >
      <label htmlFor={id} className="text-xs font-semibold text-foreground">
        {label}
      </label>
      {children}
    </div>
  );
}

function SummaryRow({
  label,
  children,
  strong,
}: {
  label: string;
  children: ReactNode;
  strong?: boolean;
}) {
  return (
    <div
      className={clsx(
        "flex items-baseline justify-between gap-4",
        strong && "font-semibold",
      )}
    >
      <dt className="text-foreground">{label}</dt>
      <dd className="tabular-nums text-foreground">{children}</dd>
    </div>
  );
}

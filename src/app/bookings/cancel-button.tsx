"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cancelBooking, cancelBookingAsLessor } from "./actions";

// Cancellation moves real money (refund/deposit release), so it's gated
// behind a native confirm() rather than firing on a single click.
export function CancelButton({
  bookingId,
  role,
}: {
  bookingId: string;
  role: "renter" | "lessor";
}) {
  const t = useTranslations("bookings");
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handle() {
    if (!confirm(t("cancelConfirm"))) {
      return;
    }
    setLoading(true);
    setError(null);
    const result = await (role === "renter" ? cancelBooking(bookingId) : cancelBookingAsLessor(bookingId));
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
        className="rounded border border-red-300 px-3 py-2 text-sm text-red-700 disabled:opacity-50 dark:border-red-700 dark:text-red-400"
      >
        {t("cancelButton")}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}

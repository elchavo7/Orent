"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/input";
import { cancelBooking, cancelBookingAsLessor } from "./actions";

// Cancellation moves real money (refund/deposit release), so it's gated
// behind a native confirm() rather than firing on a single click. Styled
// as `danger` in every state it appears — both a pending request withdrawal
// and a confirmed, money-moving cancellation end the booking outright, and
// the native confirm() already does the "are you sure" work, so varying the
// button's weight by status would just make the same action look different
// in different places.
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
    <div className="flex flex-col gap-2">
      <Button variant="danger" onClick={handle} disabled={loading}>
        {t("cancelButton")}
      </Button>
      <FieldError>{error}</FieldError>
    </div>
  );
}

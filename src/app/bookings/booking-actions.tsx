"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/input";
import { approveBooking, rejectBooking } from "./actions";

export function BookingActions({ bookingId }: { bookingId: string }) {
  const t = useTranslations("bookings");
  const router = useRouter();
  const [loading, setLoading] = useState<"approve" | "reject" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handle(action: "approve" | "reject") {
    setLoading(action);
    setError(null);
    const result = await (action === "approve" ? approveBooking(bookingId) : rejectBooking(bookingId));
    setLoading(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <Button variant="primary" onClick={() => handle("approve")} disabled={loading !== null}>
          {t("approve")}
        </Button>
        <Button variant="secondary" onClick={() => handle("reject")} disabled={loading !== null}>
          {t("reject")}
        </Button>
      </div>
      <FieldError>{error}</FieldError>
    </div>
  );
}

"use client";

import { Clock } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/input";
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
    <div className="flex flex-col gap-2">
      <Button variant="warning" onClick={handle} disabled={loading}>
        <Clock size={14} strokeWidth={1.5} />
        {t("button")}
      </Button>
      <FieldError>{error}</FieldError>
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { resolveDispute } from "./actions";

export function ResolveForm({
  bookingId,
  rentalFee,
  depositAmount,
  commissionRateSnapshot,
}: {
  bookingId: string;
  rentalFee: string;
  depositAmount: string;
  commissionRateSnapshot: string | null;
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
    <div className="flex flex-col gap-3 border-t border-border pt-3">
      {/* Money context, shown before the admin types a capture amount. */}
      <div className="grid grid-cols-3 gap-2 rounded-md border border-border bg-surface-muted p-3 text-center text-sm">
        <div className="flex flex-col gap-0.5">
          <span className="text-xs text-muted-foreground">דמי השכרה</span>
          <span className="tabular-nums font-medium text-foreground">₪{rentalFee}</span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-xs text-muted-foreground">פיקדון (מקסימום לתפיסה)</span>
          <span className="tabular-nums font-medium text-foreground">₪{depositAmount}</span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-xs text-muted-foreground">עמלת פלטפורמה</span>
          <span className="tabular-nums font-medium text-foreground">
            {commissionRateSnapshot !== null ? `${commissionRateSnapshot}%` : "—"}
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`capture-${bookingId}`}>סכום לתפיסה מהפיקדון (₪)</Label>
          <Input
            id={`capture-${bookingId}`}
            type="number"
            min={0}
            max={depositAmount}
            step="0.01"
            value={capture}
            onChange={(e) => setCapture(e.target.value)}
            className="w-36"
          />
        </div>
        <Button type="submit" disabled={loading}>
          {loading ? "שומר…" : "אשר החלטה"}
        </Button>
      </form>
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
}

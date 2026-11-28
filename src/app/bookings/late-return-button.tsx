"use client";

import { Clock } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { Label, Textarea } from "@/components/ui/input";
import { flagLateReturn } from "./actions";
import { ActionDialog } from "./action-dialog";

// Replaces the old window.prompt() with identical semantics: backing out
// makes no call; submitting with empty notes sends `undefined`.
export function LateReturnButton({ bookingId }: { bookingId: string }) {
  const t = useTranslations("bookings.lateReturn");
  const notesId = useId();
  const [notes, setNotes] = useState("");

  return (
    <ActionDialog
      triggerLabel={t("button")}
      triggerIcon={Clock}
      title={t("dialogTitle")}
      description={t("dialogBody")}
      submitLabel={t("button")}
      submitVariant="warning"
      onOpen={() => setNotes("")}
      onSubmit={async () => {
        const result = await flagLateReturn(bookingId, notes || undefined);
        return result.ok ? null : result.error;
      }}
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor={notesId}>{t("notesLabel")}</Label>
        <Textarea id={notesId} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
    </ActionDialog>
  );
}

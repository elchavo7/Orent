"use client";

import { Paperclip } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { Label } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { confirmPickup, confirmReturn } from "./actions";
import { ActionDialog, PhotoInput } from "./action-dialog";

// Pickup and return confirmation share the same shape: an optional photo,
// uploaded client-side to the private `booking-photos` bucket under the
// caller's own uid prefix, then a server action call with the path.
export function ConfirmEventForm({
  bookingId,
  kind,
}: {
  bookingId: string;
  kind: "pickup" | "return";
}) {
  const t = useTranslations("bookings");
  const tCommon = useTranslations("common.errors");
  const photoInputId = useId();
  const [file, setFile] = useState<File | null>(null);

  async function submit(): Promise<string | null> {
    let photoPath: string | undefined;
    if (file) {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return tCommon("reauth");
      const ext = file.name.split(".").pop() ?? "jpg";
      const path = `${user.id}/${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("booking-photos")
        .upload(path, file);
      if (uploadError) return uploadError.message;
      photoPath = path;
    }

    const result = await (kind === "pickup"
      ? confirmPickup(bookingId, photoPath)
      : confirmReturn(bookingId, photoPath));
    return result.ok ? null : result.error;
  }

  const label = kind === "pickup" ? t("confirmPickup") : t("confirmReturn");

  return (
    <ActionDialog
      triggerLabel={label}
      triggerVariant="primary"
      title={kind === "pickup" ? t("dialogs.pickupTitle") : t("dialogs.returnTitle")}
      description={kind === "pickup" ? t("dialogs.pickupBody") : t("dialogs.returnBody")}
      submitLabel={label}
      onOpen={() => setFile(null)}
      onSubmit={submit}
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor={photoInputId}>{t("photoLabel")}</Label>
        <PhotoInput id={photoInputId} onChange={setFile} />
        {file && (
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Paperclip size={14} strokeWidth={1.5} aria-hidden className="shrink-0" />
            {t("photoSelected", { name: file.name })}
          </p>
        )}
      </div>
    </ActionDialog>
  );
}

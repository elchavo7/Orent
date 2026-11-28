"use client";

import { Paperclip } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { Label, Textarea } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { fileDamageClaim } from "./actions";
import { ActionDialog, PhotoInput } from "./action-dialog";

// Lessor-only, from a `returned` booking still within the claim window —
// photo + notes are both required (enforced again server-side).
export function DamageClaimForm({ bookingId }: { bookingId: string }) {
  const t = useTranslations("bookings");
  const tCommon = useTranslations("common.errors");
  const photoInputId = useId();
  const notesId = useId();
  const [file, setFile] = useState<File | null>(null);
  const [notes, setNotes] = useState("");

  async function submit(): Promise<string | null> {
    if (!file || !notes.trim()) return t("damageClaim.errors.missingFields");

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

    const result = await fileDamageClaim(bookingId, path, notes);
    return result.ok ? null : result.error;
  }

  return (
    <ActionDialog
      triggerLabel={t("damageClaim.submit")}
      title={t("dialogs.damageTitle")}
      description={t("dialogs.damageBody")}
      submitLabel={t("damageClaim.submit")}
      submitVariant="danger"
      onOpen={() => {
        setFile(null);
        setNotes("");
      }}
      onSubmit={submit}
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor={photoInputId}>{t("damageClaim.photoLabel")}</Label>
        <PhotoInput id={photoInputId} required onChange={setFile} />
        {file && (
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Paperclip size={14} strokeWidth={1.5} aria-hidden className="shrink-0" />
            {t("photoSelected", { name: file.name })}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={notesId}>{t("damageClaim.notesLabel")}</Label>
        <Textarea
          id={notesId}
          required
          placeholder={t("damageClaim.notesPlaceholder")}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>
    </ActionDialog>
  );
}

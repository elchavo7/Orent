"use client";

import { Paperclip } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { FieldError, Label, Textarea } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { fileDamageClaim } from "./actions";

// Lessor-only, from a `returned` booking still within the claim window —
// photo + notes are both required (enforced again server-side).
export function DamageClaimForm({ bookingId }: { bookingId: string }) {
  const t = useTranslations("bookings");
  const tCommon = useTranslations("common.errors");
  const router = useRouter();
  const photoInputId = useId();
  const notesId = useId();
  const [file, setFile] = useState<File | null>(null);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file || !notes.trim()) {
      setError(t("damageClaim.errors.missingFields"));
      return;
    }
    setLoading(true);
    setError(null);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      setError(tCommon("reauth"));
      return;
    }
    const ext = file.name.split(".").pop() ?? "jpg";
    const path = `${user.id}/${Date.now()}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from("booking-photos")
      .upload(path, file);
    if (uploadError) {
      setLoading(false);
      setError(uploadError.message);
      return;
    }

    const result = await fileDamageClaim(bookingId, path, notes);
    setLoading(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={photoInputId}>{t("damageClaim.photoLabel")}</Label>
        <input
          id={photoInputId}
          type="file"
          accept="image/*"
          required
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-md file:border file:border-border file:bg-surface file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-foreground hover:file:bg-surface-muted"
        />
        {file && (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Paperclip size={12} strokeWidth={1.5} className="shrink-0" />
            {t("photoSelected", { name: file.name })}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={notesId}>{t("damageClaim.notesLabel")}</Label>
        <Textarea
          id={notesId}
          required
          placeholder={t("damageClaim.notesPlaceholder")}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>
      <Button type="submit" variant="danger" disabled={loading} className="self-start">
        {t("damageClaim.submit")}
      </Button>
      <FieldError>{error}</FieldError>
    </form>
  );
}

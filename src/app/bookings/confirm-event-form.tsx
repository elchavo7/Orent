"use client";

import { Paperclip } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { FieldError, Label } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { confirmPickup, confirmReturn } from "./actions";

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
  const router = useRouter();
  const photoInputId = useId();
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    let photoPath: string | undefined;
    if (file) {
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
      photoPath = path;
    }

    const result = await (kind === "pickup"
      ? confirmPickup(bookingId, photoPath)
      : confirmReturn(bookingId, photoPath));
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
        <Label htmlFor={photoInputId}>{t("photoLabel")}</Label>
        <input
          id={photoInputId}
          type="file"
          accept="image/*"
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
      <Button type="submit" variant="primary" disabled={loading} className="self-start">
        {kind === "pickup" ? t("confirmPickup") : t("confirmReturn")}
      </Button>
      <FieldError>{error}</FieldError>
    </form>
  );
}

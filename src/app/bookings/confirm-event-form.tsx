"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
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
    <form onSubmit={handleSubmit} className="mt-2 flex flex-col gap-2">
      <input
        type="file"
        accept="image/*"
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
      />
      <button
        type="submit"
        disabled={loading}
        className="rounded bg-zinc-900 px-3 py-2 text-sm text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {kind === "pickup" ? t("confirmPickup") : t("confirmReturn")}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </form>
  );
}

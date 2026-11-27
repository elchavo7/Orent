"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { fileDamageClaim } from "./actions";

// Lessor-only, from a `returned` booking still within the claim window —
// photo + notes are both required (enforced again server-side).
export function DamageClaimForm({ bookingId }: { bookingId: string }) {
  const t = useTranslations("bookings");
  const tCommon = useTranslations("common.errors");
  const router = useRouter();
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
    <form onSubmit={handleSubmit} className="mt-2 flex flex-col gap-2">
      <input
        type="file"
        accept="image/*"
        required
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
      />
      <textarea
        required
        placeholder={t("damageClaim.notesPlaceholder")}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        className="rounded border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-700"
      />
      <button
        type="submit"
        disabled={loading}
        className="rounded border border-red-300 px-3 py-2 text-sm text-red-700 disabled:opacity-50 dark:border-red-700 dark:text-red-400"
      >
        {t("damageClaim.submit")}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </form>
  );
}

"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { saveIdPhotoPath } from "./actions";

export function IdPhotoUploadForm() {
  const t = useTranslations("onboardingIdPhoto");
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setLoading(true);
    setError(null);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      setError(t("errors.reauth"));
      return;
    }

    const ext = file.name.split(".").pop() ?? "jpg";
    const path = `${user.id}/${Date.now()}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from("id-photos")
      .upload(path, file);

    if (uploadError) {
      setLoading(false);
      setError(uploadError.message);
      return;
    }

    const result = await saveIdPhotoPath(path);
    setLoading(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="id-photo-file">{t("fileLabel")}</Label>
        <Input
          id="id-photo-file"
          type="file"
          accept="image/*"
          required
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
      </div>
      <FieldError>{error}</FieldError>
      <Button type="submit" disabled={loading}>
        {loading ? t("uploadPending") : t("upload")}
      </Button>
    </form>
  );
}

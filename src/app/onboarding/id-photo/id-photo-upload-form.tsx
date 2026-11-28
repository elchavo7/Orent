"use client";

import { IdCard, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FileDrop } from "@/components/ui/file-drop";
import { createClient } from "@/lib/supabase/client";
import { saveIdPhotoPath } from "./actions";

// Upload flow unchanged: client upload to the private id-photos bucket under
// the user's uid prefix, then saveIdPhotoPath records it. `replace` = the
// user already uploaded one that's still pending review; the same flow
// overwrites the recorded path.
export function IdPhotoUploadForm({ replace = false }: { replace?: boolean }) {
  const t = useTranslations("onboardingIdPhoto");
  const router = useRouter();
  const [open, setOpen] = useState(!replace);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const previewRef = useRef<string | null>(null);

  // Object URL for the local preview; the previous one is revoked on every
  // change and on unmount so nothing leaks.
  function selectFile(next: File | null) {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = next ? URL.createObjectURL(next) : null;
    setPreviewUrl(previewRef.current);
    setFile(next);
  }

  useEffect(
    () => () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    },
    [],
  );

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
    selectFile(null);
    if (replace) setOpen(false);
    router.refresh();
  }

  if (!open) {
    return (
      <Button variant="secondary" size="lg" className="w-full" onClick={() => setOpen(true)}>
        {t("replace")}
      </Button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5" aria-busy={loading}>
      {file && previewUrl ? (
        <div className="flex flex-col gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- local object URL preview */}
          <img
            src={previewUrl}
            alt={t("selectedAlt")}
            className="max-h-72 w-full rounded-xl border border-border bg-surface-muted object-contain"
          />
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="min-w-0 truncate text-muted-foreground" dir="ltr">
              {file.name}
            </span>
            <Button
              variant="link"
              className="text-sm"
              disabled={loading}
              onClick={() => {
                selectFile(null);
                setError(null);
              }}
            >
              {t("chooseAnother")}
            </Button>
          </div>
        </div>
      ) : (
        <FileDrop
          id="id-photo-file"
          accept="image/*"
          icon={IdCard}
          title={t("chooseFile")}
          hint={t("fileHint")}
          invalid={Boolean(error)}
          describedBy={error ? "id-photo-error" : undefined}
          onFiles={(files) => {
            setError(null);
            selectFile(files[0] ?? null);
          }}
        />
      )}

      {error && (
        <div id="id-photo-error">
          <Alert tone="danger">{error}</Alert>
        </div>
      )}

      <div className="flex flex-col gap-3">
        <Button type="submit" size="lg" className="w-full" disabled={!file || loading}>
          {loading && <Loader2 className="size-5 animate-spin" strokeWidth={1.5} aria-hidden />}
          {loading ? t("uploadPending") : t("upload")}
        </Button>
        {replace && (
          <Button
            variant="ghost"
            size="lg"
            className="w-full"
            disabled={loading}
            onClick={() => {
              setOpen(false);
              selectFile(null);
              setError(null);
            }}
          >
            {t("cancelReplace")}
          </Button>
        )}
      </div>
    </form>
  );
}

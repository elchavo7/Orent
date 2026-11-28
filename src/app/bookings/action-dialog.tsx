"use client";

import type { LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useId, useState, type ReactNode } from "react";
import { Alert } from "@/components/ui/alert";
import { Button, type ButtonVariant } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

// One pattern for every heavier booking step (confirm pickup/return, review,
// damage claim, late return, cancel): a compact trigger button on the row
// opens a Dialog holding the form. The caller owns the form fields and the
// server call; this owns open/loading/error state and the refresh on
// success. `onSubmit` resolves to an error message, or null on success.
export function ActionDialog({
  triggerLabel,
  triggerVariant = "secondary",
  triggerIcon: TriggerIcon,
  title,
  description,
  submitLabel,
  submitVariant = "primary",
  dismissLabel,
  onOpen,
  onSubmit,
  children,
}: {
  triggerLabel: string;
  triggerVariant?: ButtonVariant;
  triggerIcon?: LucideIcon;
  title: string;
  description?: string;
  submitLabel: string;
  submitVariant?: ButtonVariant;
  /** Footer "back out" label; defaults to common.cancel. */
  dismissLabel?: string;
  /** Reset caller-owned field state each time the dialog opens. */
  onOpen?: () => void;
  onSubmit: () => Promise<string | null>;
  children?: ReactNode;
}) {
  const tCommon = useTranslations("common");
  const router = useRouter();
  const formId = useId();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function openDialog() {
    setError(null);
    onOpen?.();
    setOpen(true);
  }

  function close() {
    // Don't let the dialog vanish mid-request; the result needs somewhere to land.
    if (!loading) setOpen(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const result = await onSubmit();
    setLoading(false);
    if (result) {
      setError(result);
      return;
    }
    setOpen(false);
    router.refresh();
  }

  return (
    <>
      <Button variant={triggerVariant} onClick={openDialog}>
        {TriggerIcon && <TriggerIcon size={16} strokeWidth={1.5} aria-hidden />}
        {triggerLabel}
      </Button>
      <Dialog
        open={open}
        onClose={close}
        title={title}
        closeLabel={tCommon("close")}
        footer={
          <>
            <Button variant="ghost" onClick={close} disabled={loading}>
              {dismissLabel ?? tCommon("cancel")}
            </Button>
            <Button type="submit" form={formId} variant={submitVariant} disabled={loading}>
              {submitLabel}
            </Button>
          </>
        }
      >
        <form id={formId} onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
          {description && <p className="text-[0.9375rem] text-foreground">{description}</p>}
          {children}
          {error && <Alert tone="danger">{error}</Alert>}
        </form>
      </Dialog>
    </>
  );
}

// Styled native file input for an optional/required single photo. Logical
// margin on the file button so it sits correctly in RTL.
export function PhotoInput({
  id,
  required,
  onChange,
  describedBy,
}: {
  id: string;
  required?: boolean;
  onChange: (file: File | null) => void;
  describedBy?: string;
}) {
  return (
    <input
      id={id}
      type="file"
      accept="image/*"
      required={required}
      aria-describedby={describedBy}
      onChange={(e) => onChange(e.target.files?.[0] ?? null)}
      className="block w-full cursor-pointer rounded-lg border border-dashed border-border-strong p-3 text-sm text-muted-foreground transition-colors hover:border-foreground file:me-3 file:cursor-pointer file:rounded-lg file:border file:border-border-strong file:bg-surface file:px-3 file:py-2 file:text-sm file:font-medium file:text-foreground"
    />
  );
}

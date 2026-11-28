"use client";

import { clsx } from "clsx";
import { Loader2, Upload } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";

// Styled file picker: a dashed drop zone whose whole surface is the <label>
// for a visually hidden <input type="file">, so click, keyboard (Tab to the
// input, Enter/Space) and drag-and-drop all work. Hands real File objects to
// `onFiles`; the caller owns uploading. Text comes in as props (i18n).
export function FileDrop({
  id,
  accept,
  multiple = false,
  onFiles,
  title,
  hint,
  busy = false,
  busyLabel,
  disabled = false,
  invalid = false,
  describedBy,
  icon: Icon = Upload,
  compact = false,
  className,
}: {
  id: string;
  accept?: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  title: ReactNode;
  hint?: ReactNode;
  busy?: boolean;
  busyLabel?: ReactNode;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
  icon?: LucideIcon;
  /** Shorter tile (e.g. "add more" next to a photo grid). */
  compact?: boolean;
  className?: string;
}) {
  const [dragging, setDragging] = useState(false);
  const inactive = disabled || busy;

  function accepts(file: File) {
    if (!accept) return true;
    return accept.split(",").some((rule) => {
      const r = rule.trim();
      if (r.endsWith("/*")) return file.type.startsWith(r.slice(0, -1));
      if (r.startsWith(".")) return file.name.toLowerCase().endsWith(r.toLowerCase());
      return file.type === r;
    });
  }

  return (
    <label
      htmlFor={id}
      onDragOver={(e) => {
        if (inactive) return;
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        if (inactive) return;
        const files = Array.from(e.dataTransfer.files).filter(accepts);
        if (files.length) onFiles(multiple ? files : files.slice(0, 1));
      }}
      className={clsx(
        "group relative flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-6 text-center transition-[border-color,background-color] duration-200 ease-out",
        "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-foreground",
        compact ? "min-h-28 py-4" : "min-h-44 py-8",
        inactive ? "cursor-not-allowed opacity-70" : "cursor-pointer hover:border-foreground hover:bg-surface-muted",
        dragging ? "border-foreground bg-surface-muted" : invalid ? "border-danger" : "border-border-strong",
        className,
      )}
    >
      <input
        id={id}
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={inactive}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        className="sr-only"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          // Reset so picking the same file again still fires onChange.
          e.target.value = "";
          if (files.length) onFiles(files);
        }}
      />
      {busy ? (
        <Loader2 className="size-6 animate-spin text-muted-foreground" strokeWidth={1.5} aria-hidden />
      ) : (
        <Icon className="size-6 text-foreground" strokeWidth={1.5} aria-hidden />
      )}
      <span className="text-base font-medium text-foreground">{busy && busyLabel ? busyLabel : title}</span>
      {hint && !compact && <span className="text-sm text-muted-foreground">{hint}</span>}
    </label>
  );
}

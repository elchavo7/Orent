import { clsx } from "clsx";

export type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger";

const toneClasses: Record<BadgeTone, string> = {
  neutral: "bg-surface-muted text-muted-foreground",
  accent: "bg-accent-muted text-accent",
  success: "bg-success-muted text-success",
  warning: "bg-warning-muted text-warning",
  danger: "bg-danger-muted text-danger",
};

export function Badge({ tone = "neutral", children }: { tone?: BadgeTone; children: React.ReactNode }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        toneClasses[tone],
      )}
    >
      {children}
    </span>
  );
}

// Maps a booking's status to a badge tone — the single place this mapping
// lives, so every page that shows booking status agrees on what it means.
export function bookingStatusTone(status: string): BadgeTone {
  switch (status) {
    case "requested":
    case "approved":
      return "warning";
    case "confirmed":
    case "picked_up":
    case "returned":
      return "accent";
    case "completed":
      return "success";
    case "disputed":
      return "danger";
    case "rejected":
    case "cancelled":
      return "neutral";
    default:
      return "neutral";
  }
}

import { clsx } from "clsx";
import { User } from "lucide-react";

export type GlyphAvatarSize = "sm" | "md" | "lg" | "xl";

const sizes: Record<GlyphAvatarSize, { box: string; icon: number }> = {
  sm: { box: "size-8", icon: 16 },
  md: { box: "size-10", icon: 20 },
  lg: { box: "size-14", icon: 26 },
  xl: { box: "size-24", icon: 44 },
};

// Avatar for a person we have no name for (users carry no display name in v1:
// listing owners, public profiles, signed-out visitors). A neutral person
// glyph rather than an invented initial. Same footprint as <Avatar>.
// Decorative unless `label` is passed.
export function GlyphAvatar({
  size = "md",
  label,
  className,
}: {
  size?: GlyphAvatarSize;
  label?: string;
  className?: string;
}) {
  const s = sizes[size];
  return (
    <span
      className={clsx(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-surface-muted text-muted-foreground",
        s.box,
        className,
      )}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <User size={s.icon} strokeWidth={1.5} aria-hidden />
    </span>
  );
}

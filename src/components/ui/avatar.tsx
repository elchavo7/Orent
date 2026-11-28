import { clsx } from "clsx";

export type AvatarSize = "sm" | "md" | "lg";

const sizeClasses: Record<AvatarSize, string> = {
  sm: "size-8 text-sm",
  md: "size-10 text-base",
  lg: "size-14 text-xl",
};

// First visible character of a display name, or of an email's local part.
// Array.from keeps a surrogate pair (or a Hebrew letter) intact.
export function avatarInitial(nameOrEmail: string | null | undefined) {
  const source = (nameOrEmail ?? "").split("@")[0].trim();
  const first = Array.from(source)[0];
  return first ? first.toLocaleUpperCase() : "?";
}

// Initial-letter circle — no photo uploads in v1, so no <img> path.
// Decorative by default (the name is almost always printed next to it);
// pass `label` when it stands alone.
export function Avatar({
  name,
  size = "md",
  label,
  className,
}: {
  name: string | null | undefined;
  size?: AvatarSize;
  label?: string;
  className?: string;
}) {
  return (
    <span
      className={clsx(
        "inline-flex shrink-0 select-none items-center justify-center rounded-full bg-foreground font-medium text-background",
        sizeClasses[size],
        className,
      )}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {avatarInitial(name)}
    </span>
  );
}

"use client";

import Link from "next/link";
import { clsx } from "clsx";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";

export type MenuItem =
  | { type?: "link"; label: ReactNode; href: string; tone?: "default" | "danger"; emphasis?: boolean }
  | { type: "button"; label: ReactNode; onSelect: () => void; tone?: "default" | "danger"; emphasis?: boolean }
  // Server action (e.g. sign out) — rendered as a <form action> submit button.
  | {
      type: "form";
      label: ReactNode;
      action: (formData: FormData) => void | Promise<void>;
      tone?: "default" | "danger";
      emphasis?: boolean;
    }
  | { type: "separator" };

const itemClass =
  "flex w-full items-center px-4 py-2.5 text-start text-sm transition-colors duration-150 hover:bg-surface-muted focus-visible:bg-surface-muted focus-visible:outline-none!";

// Dropdown menu: a trigger button + a floating list (shadow-menu, scale-in).
// Closes on outside pointerdown, Escape (focus returns to trigger), Tab, and
// selection. Arrow keys / Home / End move between items. `align="end"` pins it
// to the trigger's end edge (right in LTR, left in RTL).
export function Menu({
  trigger,
  triggerLabel,
  triggerClassName,
  items,
  align = "end",
  menuClassName,
}: {
  trigger: ReactNode;
  /** Accessible name for the trigger when its content is icon-only. */
  triggerLabel?: string;
  triggerClassName?: string;
  items: MenuItem[];
  align?: "start" | "end";
  menuClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  const menuItems = () =>
    Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);

  const close = useCallback((returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    menuItems()[0]?.focus();
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const onMenuKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const list = menuItems();
    const index = list.indexOf(document.activeElement as HTMLElement);
    switch (e.key) {
      case "Escape":
        e.preventDefault();
        close(true);
        break;
      case "Tab":
        setOpen(false);
        break;
      case "ArrowDown":
        e.preventDefault();
        list[(index + 1) % list.length]?.focus();
        break;
      case "ArrowUp":
        e.preventDefault();
        list[(index - 1 + list.length) % list.length]?.focus();
        break;
      case "Home":
        e.preventDefault();
        list[0]?.focus();
        break;
      case "End":
        e.preventDefault();
        list[list.length - 1]?.focus();
        break;
    }
  };

  const onTriggerKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowDown" && !open) {
      e.preventDefault();
      setOpen(true);
    }
  };

  return (
    <div ref={rootRef} className="relative inline-flex">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={triggerLabel}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={onTriggerKeyDown}
        className={triggerClassName}
      >
        {trigger}
      </button>
      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          onKeyDown={onMenuKeyDown}
          className={clsx(
            "absolute top-full z-50 mt-2 min-w-60 animate-menu-in overflow-hidden rounded-xl bg-surface py-2 shadow-menu",
            align === "end"
              ? "end-0 ltr:origin-top-right rtl:origin-top-left"
              : "start-0 ltr:origin-top-left rtl:origin-top-right",
            menuClassName,
          )}
        >
          {items.map((item, i) => {
            if (item.type === "separator") {
              return <div key={i} role="separator" className="my-2 border-t border-border" />;
            }
            const cls = clsx(
              itemClass,
              item.tone === "danger" ? "text-danger" : "text-foreground",
              item.emphasis && "font-semibold",
            );
            if (item.type === "button") {
              return (
                <button
                  key={i}
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  className={cls}
                  onClick={() => {
                    close(true);
                    item.onSelect();
                  }}
                >
                  {item.label}
                </button>
              );
            }
            if (item.type === "form") {
              return (
                <form key={i} action={item.action} role="none">
                  <button type="submit" role="menuitem" tabIndex={-1} className={cls}>
                    {item.label}
                  </button>
                </form>
              );
            }
            return (
              <Link
                key={i}
                href={item.href}
                role="menuitem"
                tabIndex={-1}
                className={cls}
                onClick={() => close(false)}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

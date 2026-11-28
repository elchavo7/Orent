"use client";

import { Eye, EyeOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { forwardRef, useState } from "react";
import type { InputHTMLAttributes } from "react";
import { Input } from "@/components/ui/input";

// Password field with a show/hide toggle at the end edge (logical, so it sits
// on the left in RTL). The toggle never submits and keeps focus order:
// input → toggle → next control.
export const PasswordInput = forwardRef<
  HTMLInputElement,
  Omit<InputHTMLAttributes<HTMLInputElement>, "type">
>(({ className, ...props }, ref) => {
  const t = useTranslations("auth");
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input
        ref={ref}
        type={visible ? "text" : "password"}
        className={`pe-12 ${className ?? ""}`}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? t("hidePassword") : t("showPassword")}
        aria-pressed={visible}
        className="absolute inset-y-0 end-0 flex w-12 items-center justify-center rounded-e-lg text-muted-foreground transition-colors duration-150 hover:text-foreground"
      >
        {visible ? (
          <EyeOff className="size-5" strokeWidth={1.5} aria-hidden />
        ) : (
          <Eye className="size-5" strokeWidth={1.5} aria-hidden />
        )}
      </button>
    </div>
  );
});
PasswordInput.displayName = "PasswordInput";

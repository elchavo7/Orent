"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { approveVerification } from "./actions";

export function ApproveButton({ userId }: { userId: string }) {
  const t = useTranslations("admin.verifications");
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setLoading(true);
    setError(null);
    const result = await approveVerification(userId);
    setLoading(false);
    if (result.ok) {
      router.refresh();
      return;
    }
    setError(result.error);
  }

  return (
    <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end">
      <Button onClick={handleClick} disabled={loading}>
        {loading ? t("approving") : t("approve")}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

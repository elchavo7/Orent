"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { approveListing } from "./actions";

export function ApproveButton({ listingId }: { listingId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setLoading(true);
    setError(null);
    const result = await approveListing(listingId);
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
        {loading ? "מאשר…" : "אשר פרסום"}
      </Button>
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
}

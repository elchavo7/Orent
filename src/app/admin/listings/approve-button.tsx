"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { approveListing } from "./actions";

export function ApproveButton({ listingId }: { listingId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    setLoading(true);
    const result = await approveListing(listingId);
    setLoading(false);
    if (result.ok) router.refresh();
  }

  return (
    <button
      onClick={handleClick}
      disabled={loading}
      className="rounded bg-zinc-900 px-3 py-2 text-sm text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
    >
      אשר פרסום
    </button>
  );
}

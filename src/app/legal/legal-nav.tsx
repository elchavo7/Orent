"use client";

import { usePathname } from "next/navigation";
import { SegmentedControl } from "@/components/ui/segmented-control";

// In-context navigation between the two legal pages — a pill segmented
// control with the current page raised. Purely presentational: the routes
// and content it links to are unchanged.
export function LegalNav({
  ariaLabel,
  termsLabel,
  rentalAgreementLabel,
}: {
  ariaLabel: string;
  termsLabel: string;
  rentalAgreementLabel: string;
}) {
  const pathname = usePathname();

  return (
    <SegmentedControl
      label={ariaLabel}
      items={[
        { href: "/legal/terms", label: termsLabel, active: pathname === "/legal/terms" },
        {
          href: "/legal/rental-agreement",
          label: rentalAgreementLabel,
          active: pathname === "/legal/rental-agreement",
        },
      ]}
    />
  );
}

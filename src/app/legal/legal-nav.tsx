"use client";

import { clsx } from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";

// In-context navigation between the two legal pages — styled as a small
// segmented tab row (not two bare underlined links competing with the
// prose below), with the current page highlighted. Purely presentational:
// the routes and content it links to are unchanged.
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

  const tabs = [
    { href: "/legal/terms", label: termsLabel },
    { href: "/legal/rental-agreement", label: rentalAgreementLabel },
  ];

  return (
    <nav
      aria-label={ariaLabel}
      className="inline-flex w-full max-w-[70ch] gap-1 rounded-md bg-surface-muted p-1 text-sm"
    >
      {tabs.map((tab) => {
        const active = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={clsx(
              "flex-1 rounded-md px-3 py-1.5 text-center font-medium transition-colors",
              active
                ? "bg-surface text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}

import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { buttonClassName } from "@/components/ui/button";

// Entry point into the product, not a marketing page (Operate mode) — the
// two things a first-time visitor needs are "browse" and "list an item";
// sign-in/sign-up stay reachable here too since the global header carries
// no account nav of its own.
export default async function Home() {
  const t = await getTranslations("home");

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-10 px-6 py-16">
      <div className="flex max-w-md flex-col items-center gap-2 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">O Rent</h1>
        <p className="text-muted-foreground">{t("tagline")}</p>
      </div>

      <div className="flex w-full max-w-sm flex-col gap-3 sm:w-auto sm:flex-row">
        <Link
          href="/listings"
          className={buttonClassName("primary", "w-full sm:w-auto sm:flex-1")}
        >
          {t("browseListings")}
        </Link>
        <Link
          href="/listings/new"
          className={buttonClassName("secondary", "w-full sm:w-auto sm:flex-1")}
        >
          {t("listYourItem")}
        </Link>
      </div>

      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <Link href="/sign-in" className="transition-colors hover:text-foreground hover:underline">
          {t("signIn")}
        </Link>
        <span aria-hidden="true">·</span>
        <Link href="/sign-up" className="transition-colors hover:text-foreground hover:underline">
          {t("signUp")}
        </Link>
      </div>
    </main>
  );
}

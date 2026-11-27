import { getTranslations } from "next-intl/server";
import Link from "next/link";

export default async function Home() {
  const t = await getTranslations("home");

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-16 text-center">
      <h1 className="text-3xl font-semibold">O Rent</h1>
      <p className="text-zinc-600 dark:text-zinc-400">{t("tagline")}</p>
      <div className="flex gap-3">
        <Link
          href="/listings"
          className="rounded border border-zinc-300 px-3 py-2 dark:border-zinc-700"
        >
          {t("browseListings")}
        </Link>
        <Link
          href="/sign-in"
          className="rounded border border-zinc-300 px-3 py-2 dark:border-zinc-700"
        >
          {t("signIn")}
        </Link>
        <Link
          href="/sign-up"
          className="rounded bg-zinc-900 px-3 py-2 text-white dark:bg-zinc-100 dark:text-zinc-900"
        >
          {t("signUp")}
        </Link>
      </div>
    </main>
  );
}

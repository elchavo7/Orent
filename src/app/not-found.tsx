import { SearchX } from "lucide-react";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { buttonClassName } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

// Shown for unknown URLs and whenever a page calls notFound() (missing
// listing or profile). Renders inside the root layout, so the header stays.
export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <main className="flex flex-1 flex-col">
      <Container className="flex flex-1 flex-col items-center justify-center gap-4 py-20 text-center">
        <SearchX
          size={36}
          strokeWidth={1.5}
          aria-hidden
          className="text-muted-foreground"
        />
        <div className="flex max-w-md flex-col gap-2">
          <h1 className="text-[1.625rem] font-semibold tracking-tight text-foreground">
            {t("title")}
          </h1>
          <p className="text-muted-foreground">{t("body")}</p>
        </div>
        <div className="mt-2 flex flex-wrap justify-center gap-3">
          <Link
            href="/listings"
            className={buttonClassName("primary", undefined, "lg")}
          >
            {t("action")}
          </Link>
          <Link
            href="/"
            className={buttonClassName("secondary", undefined, "lg")}
          >
            {t("home")}
          </Link>
        </div>
      </Container>
    </main>
  );
}

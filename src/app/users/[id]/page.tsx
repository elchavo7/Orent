import { avg, count, desc, eq } from "drizzle-orm";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { reviews, users } from "@/lib/schema";

// Public profile — no auth required, like a listing page. Shows the
// aggregate rating (average + count of reviews where targetId = this user)
// and the individual reviews left about them.
export default async function UserProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const db = getDb();
  const [user] = await db.select({ id: users.id }).from(users).where(eq(users.id, id)).limit(1);
  if (!user) notFound();

  const [agg] = await db
    .select({ average: avg(reviews.rating), total: count() })
    .from(reviews)
    .where(eq(reviews.targetId, id));

  const reviewRows = await db
    .select({
      rating: reviews.rating,
      comment: reviews.comment,
      createdAt: reviews.createdAt,
    })
    .from(reviews)
    .where(eq(reviews.targetId, id))
    .orderBy(desc(reviews.createdAt));

  const t = await getTranslations("users.profile");
  const locale = await getLocale();

  return (
    <main className="flex flex-1 flex-col items-center gap-4 p-16">
      <h1 className="text-2xl font-semibold">{t("title")}</h1>
      {agg.total === 0 ? (
        <p className="text-zinc-600 dark:text-zinc-400">{t("noReviews")}</p>
      ) : (
        <p className="text-lg">
          {t("ratingCount", { rating: Number(agg.average).toFixed(1), count: agg.total })}
        </p>
      )}
      <ul className="flex w-full max-w-md flex-col gap-3">
        {reviewRows.map((r, i) => (
          <li key={i} className="rounded border border-zinc-300 p-4 dark:border-zinc-700">
            <p>
              {"★".repeat(r.rating)}
              {"☆".repeat(5 - r.rating)}
            </p>
            {/* comment is user-generated content — rendered exactly as authored, never translated */}
            {r.comment && <p className="text-sm">{r.comment}</p>}
            <p className="text-xs text-zinc-500">
              {new Date(r.createdAt).toLocaleDateString(locale === "en" ? "en-US" : "he-IL")}
            </p>
          </li>
        ))}
      </ul>
    </main>
  );
}

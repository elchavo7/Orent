import { avg, count, desc, eq } from "drizzle-orm";
import { Star } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { RatingStars } from "@/components/ui/rating-stars";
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
  const hasReviews = agg.total > 0;

  return (
    <main className="flex flex-1 flex-col items-center gap-8 px-6 py-16">
      <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>

      {hasReviews ? (
        <div className="flex w-full max-w-md flex-col items-center gap-2 rounded-lg border border-border bg-surface px-6 py-8 text-center">
          <p className="text-4xl font-semibold tabular-nums">{Number(agg.average).toFixed(1)}</p>
          <RatingStars rating={Number(agg.average)} size={20} />
          <p className="text-sm text-muted-foreground">{t("reviewCount", { count: agg.total })}</p>
        </div>
      ) : (
        <div className="flex w-full max-w-md flex-col items-center gap-2 rounded-lg border border-dashed border-border px-6 py-10 text-center">
          <Star size={28} strokeWidth={1.5} className="text-muted-foreground" />
          <p className="text-muted-foreground">{t("noReviews")}</p>
        </div>
      )}

      {hasReviews && (
        <ul className="flex w-full max-w-md flex-col gap-4">
          {reviewRows.map((r, i) => (
            <li
              key={i}
              className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-4"
            >
              <RatingStars rating={r.rating} size={14} />
              {/* comment is user-generated content — rendered exactly as authored, never translated */}
              {r.comment && <p className="text-sm text-foreground">{r.comment}</p>}
              <p className="text-xs text-muted-foreground">
                {new Date(r.createdAt).toLocaleDateString(locale === "en" ? "en-US" : "he-IL")}
              </p>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

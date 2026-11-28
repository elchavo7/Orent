import { sql } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { Card } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/ui/page-header";
import { getDb } from "@/lib/db";
import { formatShekels } from "@/lib/format";

// Pilot metrics (docs/v1-plan.md "Metrics" bullet): one-shot aggregate SQL
// queries computed at page-load time, no analytics pipeline. Each number's
// exact formula is shown next to it so it stays auditable without reading
// this file.
export default async function AdminMetricsPage() {
  const t = await getTranslations("admin.metrics");
  const db = getDb();

  const [{ rows: availableRows }, { rows: viewRows }, { rows: repeatRows }, { rows: txRows }, { rows: cancelRows }] =
    await Promise.all([
      db.execute(sql`select count(*)::int as available from listings where status = 'published'`),
      db.execute(
        sql`select (select count(*) from bookings)::int as total_bookings,
                   (select coalesce(sum(view_count), 0) from listings)::int as total_views`,
      ),
      db.execute(
        sql`select renter_id, count(*)::int as completed_count
            from bookings where status = 'completed' group by renter_id`,
      ),
      db.execute(
        sql`select avg(rental_fee)::numeric(10,2) as avg_rental_fee,
                   avg(rental_fee * commission_rate_snapshot / 100)::numeric(10,2) as avg_net_revenue
            from bookings where status = 'completed'`,
      ),
      db.execute(
        sql`select count(*) filter (where status = 'cancelled')::int as cancelled,
                   count(*) filter (where status != 'requested')::int as denom
            from bookings`,
      ),
    ]);

  const availableItems = Number(availableRows[0].available);

  const totalBookings = Number(viewRows[0].total_bookings);
  const totalViews = Number(viewRows[0].total_views);
  const bookingRateFromViews = totalViews > 0 ? totalBookings / totalViews : null;

  const renterCompletedCounts = repeatRows as unknown as { renter_id: string; completed_count: number }[];
  const rentersWithCompleted = renterCompletedCounts.length;
  const repeatRenters = renterCompletedCounts.filter((r) => r.completed_count > 1).length;
  const repeatRentalFrequency = rentersWithCompleted > 0 ? repeatRenters / rentersWithCompleted : null;

  const avgTransactionValue = txRows[0].avg_rental_fee !== null ? Number(txRows[0].avg_rental_fee) : null;
  const netRevenuePerTransaction =
    txRows[0].avg_net_revenue !== null ? Number(txRows[0].avg_net_revenue) : null;

  const cancelled = Number(cancelRows[0].cancelled);
  const cancelDenom = Number(cancelRows[0].denom);
  const cancellationRate = cancelDenom > 0 ? cancelled / cancelDenom : null;

  const metrics = [
    { key: "available", value: String(availableItems) },
    { key: "bookingRate", value: formatPercent(bookingRateFromViews) },
    { key: "repeatRate", value: formatPercent(repeatRentalFrequency) },
    {
      key: "avgValue",
      value: avgTransactionValue !== null ? formatShekels(avgTransactionValue) : "—",
    },
    { key: "cancellationRate", value: formatPercent(cancellationRate) },
    {
      key: "netRevenue",
      value: netRevenuePerTransaction !== null ? formatShekels(netRevenuePerTransaction) : "—",
    },
  ] as const;

  return (
    <Container className="flex flex-col gap-8 py-8 sm:py-10">
      <PageHeader title={t("title")} description={t("description")} />
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {metrics.map((m) => (
          <Card key={m.key} padding="md" className="flex flex-col gap-3">
            <dt className="text-sm font-medium text-muted-foreground">{t(`items.${m.key}.label`)}</dt>
            <dd className="flex flex-col gap-3">
              <span className="text-[2rem] leading-none font-semibold tracking-tight tabular-nums text-foreground">
                {m.value}
              </span>
              <span className="text-xs leading-relaxed text-muted-foreground">
                {t(`items.${m.key}.formula`)}
              </span>
            </dd>
          </Card>
        ))}
      </dl>
    </Container>
  );
}

function formatPercent(ratio: number | null): string {
  return ratio === null ? "—" : `${(ratio * 100).toFixed(1)}%`;
}

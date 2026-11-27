import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";

// Pilot metrics (docs/v1-plan.md "Metrics" bullet): one-shot aggregate SQL
// queries computed at page-load time, no analytics pipeline. Each number's
// exact formula is shown next to it so it stays auditable without reading
// this file.
export default async function AdminMetricsPage() {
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
    {
      label: "פריטים זמינים",
      value: availableItems,
      formula: "count(listings) כאשר status = 'published'",
    },
    {
      label: "שיעור הזמנה מצפיות",
      value: formatPercent(bookingRateFromViews),
      formula: "סה״כ בקשות הזמנה (bookings) / סה״כ צפיות (listings.view_count)",
    },
    {
      label: "שיעור שכירות חוזרת",
      value: formatPercent(repeatRentalFrequency),
      formula:
        "מבין שוכרים עם לפחות הזמנה אחת completed, אחוז עם יותר מהזמנה אחת completed",
    },
    {
      label: "ערך עסקה ממוצע",
      value: avgTransactionValue !== null ? `₪${avgTransactionValue}` : "—",
      formula: "avg(rental_fee) להזמנות במצב completed",
    },
    {
      label: "שיעור ביטולים",
      value: formatPercent(cancellationRate),
      formula: "הזמנות cancelled / הזמנות שאינן requested (בקשה לבדה לא נחשבת מחויבות)",
    },
    {
      label: "הכנסה נטו לעסקה",
      value: netRevenuePerTransaction !== null ? `₪${netRevenuePerTransaction}` : "—",
      formula: "avg(rental_fee * commission_rate_snapshot / 100) להזמנות במצב completed",
    },
  ];

  return (
    <main className="flex flex-1 flex-col gap-6 p-6 md:p-10">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <h1 className="text-2xl font-semibold">מדדים</h1>
        <div className="overflow-x-auto rounded-md border border-border bg-surface">
          <table className="w-full min-w-150 border-collapse text-sm">
            <thead>
              <tr className="border-b border-border text-start">
                <th className="px-4 py-2.5 text-start font-medium text-muted-foreground">מדד</th>
                <th className="px-4 py-2.5 text-start font-medium text-muted-foreground">ערך</th>
                <th className="px-4 py-2.5 text-start font-medium text-muted-foreground">
                  נוסחה
                </th>
              </tr>
            </thead>
            <tbody>
              {metrics.map((m, i) => (
                <tr
                  key={m.label}
                  className={i < metrics.length - 1 ? "border-b border-border" : ""}
                >
                  <td className="px-4 py-3 font-medium text-foreground">{m.label}</td>
                  <td className="px-4 py-3 tabular-nums font-medium text-foreground">
                    {m.value}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{m.formula}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}

function formatPercent(ratio: number | null): string {
  return ratio === null ? "—" : `${(ratio * 100).toFixed(1)}%`;
}

import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

// Manual verification point: hits Postgres via Drizzle and returns the
// round-trip result. GET /api/health once DATABASE_URL is set.
export async function GET() {
  try {
    const db = getDb();
    const result = await db.execute(sql`select 1 as ok`);
    return NextResponse.json({ ok: true, result: result.rows });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    );
  }
}

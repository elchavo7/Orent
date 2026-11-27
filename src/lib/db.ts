import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

// Lazily create the pool so a missing DATABASE_URL never throws at import
// time (e.g. during `next build`) — only when a request actually needs it.
let pool: Pool | undefined;

export function getDb() {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
    });
  }
  return drizzle(pool, { schema });
}

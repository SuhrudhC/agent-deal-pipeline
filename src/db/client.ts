import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { Pool } from "pg";
import * as schema from "./schema";

/** Postgres in production, PGlite on a laptop and in tests. Same SQL, same code. */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

const cache = globalThis as typeof globalThis & { dealDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  cache.dealDb ??= connect().catch((error: unknown) => {
    cache.dealDb = undefined;
    throw error;
  });
  return cache.dealDb;
}

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const pool = new Pool({ connectionString: url, max: 5, connectionTimeoutMillis: 10_000 });
    // Neon drops idle connections. Without a listener that would crash the process.
    pool.on("error", (error) => console.warn("Idle database connection dropped", error.message));
    attachDatabasePool(pool);
    return drizzle(pool, { schema });
  }
  if (process.env.VERCEL) throw new Error("DATABASE_URL is not set. See the README.");
  const { openLocalDb } = await import("./local");
  return openLocalDb(process.env.PGLITE_DIR ?? ".pglite");
}

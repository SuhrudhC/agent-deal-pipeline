import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import type { Db } from "./client";
import * as schema from "./schema";

/** A Postgres that needs no server. Pass a folder to keep the data, or nothing for memory only. */
export async function openLocalDb(folder?: string): Promise<Db> {
  const db = drizzle(new PGlite(folder), { schema });
  await migrate(db, { migrationsFolder: "drizzle" });
  return db;
}

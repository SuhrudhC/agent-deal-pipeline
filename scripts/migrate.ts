/** Brings the production database up to date. Runs before every production build on Vercel. */
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;

if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") {
  console.log("Skipping migrations: only production builds change the database.");
} else if (!url) {
  throw new Error("DATABASE_URL is not set, so there is nothing to migrate. See the README.");
} else {
  const pool = new Pool({ connectionString: url, max: 1 });
  await migrate(drizzle(pool), { migrationsFolder: "drizzle" });
  await pool.end();
  console.log("Database is up to date.");
}

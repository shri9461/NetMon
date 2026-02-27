
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "../shared/schema.js";

const { Pool } = pg;

export let pool = null;
export let db = null;

if (process.env.USE_MEMORY_STORAGE !== "true" && process.env.DATABASE_URL) {
  try {
    pool = new Pool({ connectionString: process.env.DATABASE_URL });
    db = drizzle(pool, { schema });
  } catch (err) {
    console.warn("[db] Failed to initialize database:", err.message);
  }
}

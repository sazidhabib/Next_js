import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres, { type Sql } from "postgres";
import { getEnv } from "@/lib/env";
import * as schema from "./schema";

export type Database = PostgresJsDatabase<typeof schema>;

interface GlobalDbCache {
  __glossoryPgClient?: Sql;
  __glossoryDb?: Database;
}

const globalForDb = globalThis as unknown as GlobalDbCache;

/**
 * Returns a lazily initialized Drizzle ORM database instance backed by postgres.js.
 * Safe to import at module top-level during `next build` because the connection is
 * only established when `getDb()` is invoked at runtime.
 */
export function getDb(): Database {
  if (globalForDb.__glossoryDb) {
    return globalForDb.__glossoryDb;
  }

  const env = getEnv();
  const client =
    globalForDb.__glossoryPgClient ??
    postgres(env.DATABASE_URL, {
      max: env.NODE_ENV === "production" ? 10 : 5,
      idle_timeout: 20,
      connect_timeout: 10,
    });

  const db = drizzle(client, { schema });

  globalForDb.__glossoryPgClient = client;
  globalForDb.__glossoryDb = db;

  return db;
}

/**
 * Closes the shared Postgres client if open (useful for CLI scripts like db/seed.ts).
 */
export async function closeDb(): Promise<void> {
  if (globalForDb.__glossoryPgClient) {
    await globalForDb.__glossoryPgClient.end();
    globalForDb.__glossoryPgClient = undefined;
    globalForDb.__glossoryDb = undefined;
  }
}

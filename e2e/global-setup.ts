import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { sql } from "drizzle-orm";
import { Pool } from "pg";
import * as schema from "../src/lib/db/schema";
import { upsertJellyfishes } from "../src/lib/db/seed/upsert";
import { E2E_DATABASE_URL } from "./env";

/** JST の今日から `days` 日ずらした日付(YYYY-MM-DD)。 */
function jstDate(days: number): string {
  const jst = new Date(Date.now() + 9 * 60 * 60 * 1000 + days * 24 * 60 * 60 * 1000);
  return jst.toISOString().slice(0, 10);
}

/**
 * テスト用 DB を毎回まっさらにして、マイグレーション・クラゲ48種・開催中の回を入れる。
 * 票は残さないので、何度流しても同じ状態から始まる。
 */
export default async function globalSetup() {
  const pool = new Pool({ connectionString: E2E_DATABASE_URL });
  try {
    const db = drizzle(pool, { schema });
    await db.execute(sql`drop schema if exists public cascade`);
    await db.execute(sql`drop schema if exists drizzle cascade`);
    await db.execute(sql`create schema public`);
    await migrate(db, { migrationsFolder: "drizzle" });
    await db.insert(schema.elections).values({
      slug: "e2e",
      title: "E2E総選挙",
      startsOn: jstDate(-1),
      endsOn: jstDate(30),
    });
    await upsertJellyfishes(db);
  } finally {
    await pool.end();
  }
}

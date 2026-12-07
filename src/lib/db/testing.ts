import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import * as schema from "./schema";

/** 生成済みのマイグレーション SQL をそのまま流し込んだ、本物の Postgres(WASM)。テスト専用。 */
export async function createTestDb() {
  const client = new PGlite();
  const dir = path.resolve(__dirname, "../../../drizzle");
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    for (const stmt of readFileSync(path.join(dir, file), "utf8").split("--> statement-breakpoint")) {
      if (stmt.trim()) await client.exec(stmt);
    }
  }
  return drizzle(client, { schema });
}

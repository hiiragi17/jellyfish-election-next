import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

/**
 * 本番・開発で使う DB 接続(Neon)。`DATABASE_URL` は環境変数で渡す(値はコミットしない)。
 * ビルド時に import されても落ちないよう、最初に使うときに作る。
 */
let cached: ReturnType<typeof create> | undefined;

function create() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL が設定されていません(.env.local か Vercel の環境変数に書く)");
  }
  return drizzle(neon(url), { schema });
}

export function getDb() {
  cached ??= create();
  return cached;
}

export * from "./schema";

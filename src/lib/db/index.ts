import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import type { Db } from "./queries";
import * as schema from "./schema";

/**
 * 本番・開発で使う DB 接続。`DATABASE_URL` は環境変数で渡す(値はコミットしない)。
 * ふだんは Neon の HTTP ドライバ。`DATABASE_DRIVER=pg` のときだけ、ふつうの Postgres に TCP で繋ぐ
 * (E2E テストでローカルや CI の Postgres を使うため。Neon の HTTP ドライバは Neon 以外に繋がらない)。
 * ビルド時に import されても落ちないよう、最初に使うときに作る。
 */
let cached: Db | undefined;

function create(): Db {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL が設定されていません(.env.local か Vercel の環境変数に書く)");
  }
  if (process.env.DATABASE_DRIVER === "pg") {
    return drizzlePg(new Pool({ connectionString: url }), { schema });
  }
  return drizzleNeon(neon(url), { schema });
}

export function getDb(): Db {
  cached ??= create();
  return cached;
}

export * from "./schema";

import { defineConfig } from "drizzle-kit";

// ローカルでは .env.local の DATABASE_URL を読む(db:seed と同じ)。
// ファイルがなければ(CI や Vercel など)、すでにある環境変数をそのまま使う。
try {
  process.loadEnvFile(".env.local");
} catch {
  // .env.local がないだけなので無視する
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});

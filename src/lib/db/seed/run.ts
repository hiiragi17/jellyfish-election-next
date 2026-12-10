/**
 * クラゲ(#27 の本データ)とサンプルの回を入れる。`pnpm db:seed`。
 * クラゲは slug で突き合わせて上書きするので、説明文を直したあとに何度実行してもよい(票は消えない)。
 *
 * - DATABASE_URL はシェルの環境変数か `.env.local` から読む(シェルの値が優先)。本番の Neon に流すときは docs/deploy.md
 * - `--no-sample` をつけると、サンプルの回(SAMPLE_ELECTION)は入れない。本番では回を管理画面で作る
 */
import { elections, getDb } from "../index";
import { SAMPLE_ELECTION } from "./sample";
import { upsertJellyfishes } from "./upsert";

try {
  process.loadEnvFile(".env.local");
} catch {
  // .env.local がないだけ(シェルの環境変数を使う)
}

async function main() {
  const db = getDb();
  if (process.argv.includes("--no-sample")) {
    console.log("サンプルの回は入れません(--no-sample)");
  } else {
    const insertedElections = await db
      .insert(elections)
      .values(SAMPLE_ELECTION)
      .onConflictDoNothing({ target: elections.slug })
      .returning({ slug: elections.slug });
    console.log(`回を追加: ${insertedElections.length} 件`);
  }
  const upserted = await upsertJellyfishes(db);
  console.log(`クラゲを追加・更新: ${upserted.length} 件`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

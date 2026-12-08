/**
 * クラゲ(#27 の本データ)とサンプルの回を入れる。`pnpm db:seed`(`.env.local` の DATABASE_URL を使う)。
 * クラゲは slug で突き合わせて上書きするので、説明文を直したあとに何度実行してもよい(票は消えない)。
 */
import { elections, getDb } from "../index";
import { SAMPLE_ELECTION } from "./sample";
import { upsertJellyfishes } from "./upsert";

async function main() {
  const db = getDb();
  const insertedElections = await db
    .insert(elections)
    .values(SAMPLE_ELECTION)
    .onConflictDoNothing({ target: elections.slug })
    .returning({ slug: elections.slug });
  console.log(`回を追加: ${insertedElections.length} 件`);
  const upserted = await upsertJellyfishes(db);
  console.log(`クラゲを追加・更新: ${upserted.length} 件`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

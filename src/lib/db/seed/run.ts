/**
 * サンプルのクラゲを入れる。`pnpm db:seed`(`.env.local` の DATABASE_URL を使う)。
 * 同じ slug はスキップするので、何度実行してもよい。
 */
import { getDb, jellyfishes } from "../index";
import { SAMPLE_JELLYFISHES } from "./sample";

async function main() {
  const db = getDb();
  const inserted = await db
    .insert(jellyfishes)
    .values(SAMPLE_JELLYFISHES)
    .onConflictDoNothing({ target: jellyfishes.slug })
    .returning({ slug: jellyfishes.slug });
  console.log(`追加: ${inserted.length} 件 / サンプル: ${SAMPLE_JELLYFISHES.length} 件`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

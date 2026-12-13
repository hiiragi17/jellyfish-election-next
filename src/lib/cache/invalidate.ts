import { revalidateTag, updateTag } from "next/cache";
import type { CacheTag } from "./tags";

/**
 * Route Handler 用。書きこめた(201)ときだけ、タグのキャッシュをすぐ捨てる。
 * 投票した人のページは `router.refresh()` で読み直すので、古い票数を返さないよう期限切れにする(古い値を返しながら裏で読み直す `"max"` ではなく)。
 */
export function expireOnCreated(res: Response, tags: readonly CacheTag[]): Response {
  if (res.status === 201) for (const tag of tags) revalidateTag(tag, { expire: 0 });
  return res;
}

/** Server Action 用。タグのキャッシュを捨て、管理画面の次の表示から新しい値を出す。 */
export function expireTags(tags: readonly CacheTag[]): void {
  for (const tag of tags) updateTag(tag);
}

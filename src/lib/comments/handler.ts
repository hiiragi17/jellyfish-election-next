import { eq } from "drizzle-orm";
import type { Db } from "@/lib/db/queries";
import { jellyfishes } from "@/lib/db/schema";
import { identify, isJsonRequest, json, type VisitorDeps } from "@/lib/vote/visitor";
import { parseCommentInput, postComment } from "./comments";
import { containsNgWord, isBlocked, loadNgWordsForMatch } from "./moderation";

type Deps = VisitorDeps & { db: Db };

/** POST: コメントを1件書く。本文は `{ "jellyfishId": 数値, "nickname"?: 文字列, "body": 文字列 }`。 */
export async function handleCommentPost(req: Request, deps: Deps): Promise<Response> {
  // 他サイトのフォームからの送信を防ぐ(JSON はクロスサイトの単純なフォームでは送れない)
  if (!isJsonRequest(req)) {
    return json({ error: "unsupported_media_type" }, 415);
  }
  const parsed = parseCommentInput(await req.json().catch(() => null));
  if (!parsed.ok) return json({ error: parsed.error }, 400);

  const [jelly] = await deps.db
    .select({ id: jellyfishes.id })
    .from(jellyfishes)
    .where(eq(jellyfishes.id, parsed.value.jellyfishId))
    .limit(1);
  if (!jelly) return json({ error: "jellyfish_not_found" }, 404);

  const { voterHash, ipHash, setCookie } = identify(req, deps);
  // 荒らし対策(#80): ブロック中の人・回線と、NG ワードを含むものは受け付けない
  if (await isBlocked(deps.db, voterHash, ipHash)) return json({ error: "blocked" }, 403, [setCookie]);
  const { nickname, body } = parsed.value;
  if (containsNgWord([body, nickname], await loadNgWordsForMatch(deps.db))) {
    return json({ error: "ng_word" }, 400, [setCookie]);
  }
  const result = await postComment(deps.db, { ...parsed.value, voterHash, ipHash });
  if (result.ok) return json({ id: result.id }, 201, [setCookie]);
  if (result.reason === "blocked") return json({ error: "blocked" }, 403, [setCookie]);
  return json({ error: result.reason }, 429, [setCookie]);
}

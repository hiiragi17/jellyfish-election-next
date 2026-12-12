import { eq } from "drizzle-orm";
import type { Db } from "@/lib/db/queries";
import { jellyfishes } from "@/lib/db/schema";
import { identify, json, type VisitorDeps } from "@/lib/vote/visitor";
import { parseCommentInput, postComment } from "./comments";

type Deps = VisitorDeps & { db: Db };

/** POST: コメントを1件書く。本文は `{ "jellyfishId": 数値, "nickname"?: 文字列, "body": 文字列 }`。 */
export async function handleCommentPost(req: Request, deps: Deps): Promise<Response> {
  // 他サイトのフォームからの送信を防ぐ(JSON はクロスサイトの単純なフォームでは送れない)
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) {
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
  const result = await postComment(deps.db, { ...parsed.value, voterHash, ipHash });
  if (result.ok) return json({ id: result.id }, 201, [setCookie]);
  return json({ error: result.reason }, 429, [setCookie]);
}

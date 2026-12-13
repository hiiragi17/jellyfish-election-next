import { expireOnCreated } from "@/lib/cache/invalidate";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { getDb } from "@/lib/db";
import { handleCommentPost } from "@/lib/comments/handler";

export const dynamic = "force-dynamic";

/** コメントが書けたら、コメント一覧のキャッシュを捨てる(#68) */
export async function POST(req: Request) {
  const secret = process.env.VOTER_HASH_SECRET;
  if (!secret) throw new Error("VOTER_HASH_SECRET が設定されていません");
  const res = await handleCommentPost(req, { db: getDb(), secret, secureCookie: process.env.NODE_ENV === "production" });
  return expireOnCreated(res, [CACHE_TAGS.comments]);
}

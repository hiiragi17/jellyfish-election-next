import { expireOnCreated } from "@/lib/cache/invalidate";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { getDb } from "@/lib/db";
import { handleVoteGet, handleVotePost } from "@/lib/vote/handler";

export const dynamic = "force-dynamic";

function deps() {
  const secret = process.env.VOTER_HASH_SECRET;
  if (!secret) throw new Error("VOTER_HASH_SECRET が設定されていません");
  return { db: getDb(), secret, secureCookie: process.env.NODE_ENV === "production" };
}

export function GET(req: Request) {
  return handleVoteGet(req, deps());
}

/** 票が入ったら、票数を出すページのキャッシュを捨てる(#68) */
export async function POST(req: Request) {
  return expireOnCreated(await handleVotePost(req, deps()), [CACHE_TAGS.votes]);
}

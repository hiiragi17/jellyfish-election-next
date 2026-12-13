import { getDb } from "@/lib/db";
import { handleCommentPost } from "@/lib/comments/handler";

export const dynamic = "force-dynamic";

export function POST(req: Request) {
  const secret = process.env.VOTER_HASH_SECRET;
  if (!secret) throw new Error("VOTER_HASH_SECRET が設定されていません");
  return handleCommentPost(req, { db: getDb(), secret, secureCookie: process.env.NODE_ENV === "production" });
}

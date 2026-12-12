import { and, count, desc, eq, gt, sql } from "drizzle-orm";
import { MAX_SERIAL_ID } from "@/lib/db/ids";
import type { Db } from "@/lib/db/queries";
import { comments, jellyfishes } from "@/lib/db/schema";
import { BODY_MAX, IP_HOURLY_CAP, LIST_LIMIT, NICKNAME_MAX, VOTER_DAILY_CAP, VOTER_INTERVAL_SEC, charCount } from "./limits";

export * from "./limits";

export type CommentInput = { jellyfishId: number; nickname: string | null; body: string };

export type ParseResult =
  | { ok: true; value: CommentInput }
  | { ok: false; error: "invalid_jellyfish" | "empty_body" | "body_too_long" | "nickname_too_long" | "has_link" };

/** 改行とタブ以外の制御文字・見えない書式文字を取り除き、前後の空白を落とす。 */
function clean(value: string, { multiline }: { multiline: boolean }): string {
  let s = value.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b-\u001f\u007f​-‏‪-‮⁦-⁩﻿]/g, "");
  s = multiline ? s.replace(/\n{3,}/g, "\n\n") : s.replace(/\s+/g, " ");
  return s.trim();
}

/** 宣伝や誘導のスパムを減らすため、URL らしいものは受け付けない */
const LINK_RE = /(https?:\/\/|www\.|[a-z0-9-]+\.(com|net|org|jp|io|info|xyz|ru|cn|top)\b)/i;

/** API の本文 `{ jellyfishId, nickname?, body }` を確かめて、保存する形にする。 */
export function parseCommentInput(input: unknown): ParseResult {
  const o = typeof input === "object" && input !== null ? (input as Record<string, unknown>) : {};
  const { jellyfishId } = o;
  // id は serial(4バイト整数)。範囲外を DB に渡すと型変換でエラーになるので、ここで弾く
  if (typeof jellyfishId !== "number" || !Number.isSafeInteger(jellyfishId) || jellyfishId <= 0 || jellyfishId > MAX_SERIAL_ID) {
    return { ok: false, error: "invalid_jellyfish" };
  }
  const body = clean(typeof o.body === "string" ? o.body : "", { multiline: true });
  const nickname = clean(typeof o.nickname === "string" ? o.nickname : "", { multiline: false });
  if (!body) return { ok: false, error: "empty_body" };
  if (charCount(body) > BODY_MAX) return { ok: false, error: "body_too_long" };
  if (charCount(nickname) > NICKNAME_MAX) return { ok: false, error: "nickname_too_long" };
  if (LINK_RE.test(body) || LINK_RE.test(nickname)) return { ok: false, error: "has_link" };
  return { ok: true, value: { jellyfishId, nickname: nickname || null, body } };
}

export type PostResult = { ok: true; id: number } | { ok: false; reason: "too_fast" | "daily_limit" | "ip_limit" };

async function countSince(db: Db, column: typeof comments.voterHash | typeof comments.ipHash, value: string, seconds: number) {
  const [row] = await db
    .select({ n: count() })
    .from(comments)
    .where(and(eq(column, value), gt(comments.createdAt, sql`now() - ${seconds} * interval '1 second'`)));
  return row?.n ?? 0;
}

/**
 * コメントを1件保存する。連投の制限(同じ人は30秒に1件・1日10件、同じ IP は1時間に20件)を確かめてから入れる。
 * 制限は目安(同時に届くと1〜2件超えることがある)。荒らしは管理画面から消す。
 */
export async function postComment(
  db: Db,
  input: CommentInput & { voterHash: string; ipHash: string },
): Promise<PostResult> {
  if ((await countSince(db, comments.voterHash, input.voterHash, VOTER_INTERVAL_SEC)) > 0) {
    return { ok: false, reason: "too_fast" };
  }
  if ((await countSince(db, comments.voterHash, input.voterHash, 24 * 60 * 60)) >= VOTER_DAILY_CAP) {
    return { ok: false, reason: "daily_limit" };
  }
  if ((await countSince(db, comments.ipHash, input.ipHash, 60 * 60)) >= IP_HOURLY_CAP) {
    return { ok: false, reason: "ip_limit" };
  }
  const [row] = await db
    .insert(comments)
    .values({
      jellyfishId: input.jellyfishId,
      nickname: input.nickname,
      body: input.body,
      voterHash: input.voterHash,
      ipHash: input.ipHash,
    })
    .returning({ id: comments.id });
  return { ok: true, id: row.id };
}

export type PublicComment = { id: number; nickname: string | null; body: string; createdAt: Date };

/** クラゲのコメント(新しい順、最大 `limit` 件)と、全部の件数。ハッシュは返さない。 */
export async function listComments(db: Db, jellyfishId: number, limit = LIST_LIMIT) {
  const [items, [total]] = await Promise.all([
    db
      .select({ id: comments.id, nickname: comments.nickname, body: comments.body, createdAt: comments.createdAt })
      .from(comments)
      .where(eq(comments.jellyfishId, jellyfishId))
      .orderBy(desc(comments.createdAt), desc(comments.id))
      .limit(limit),
    db.select({ n: count() }).from(comments).where(eq(comments.jellyfishId, jellyfishId)),
  ]);
  return { items: items as PublicComment[], total: total?.n ?? 0 };
}

export type AdminComment = PublicComment & { jellyfishName: string; jellyfishSlug: string };

/** 管理画面の一覧(すべてのクラゲ、新しい順)。 */
export async function listCommentsForAdmin(db: Db, limit = 200): Promise<AdminComment[]> {
  return db
    .select({
      id: comments.id,
      nickname: comments.nickname,
      body: comments.body,
      createdAt: comments.createdAt,
      jellyfishName: jellyfishes.name,
      jellyfishSlug: jellyfishes.slug,
    })
    .from(comments)
    .innerJoin(jellyfishes, eq(jellyfishes.id, comments.jellyfishId))
    .orderBy(desc(comments.createdAt), desc(comments.id))
    .limit(limit);
}

/** 1件消す。消せたら true。 */
export async function deleteComment(db: Db, id: number): Promise<boolean> {
  const rows = await db.delete(comments).where(eq(comments.id, id)).returning({ id: comments.id });
  return rows.length > 0;
}

/** 表示用の日時(JST、例: 2026/12/12 10:30)。 */
export function formatCommentDate(d: Date): string {
  const parts = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}/${get("month")}/${get("day")} ${get("hour")}:${get("minute")}`;
}

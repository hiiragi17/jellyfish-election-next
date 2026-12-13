import { count, desc, eq, sql } from "drizzle-orm";
import { MAX_SERIAL_ID } from "@/lib/db/ids";
import type { Db } from "@/lib/db/queries";
import { rowsOf } from "@/lib/db/rows";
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

export type PostResult =
  | { ok: true; id: number }
  | { ok: false; reason: "too_fast" | "daily_limit" | "ip_limit" | "blocked" };

const today = sql`(now() AT TIME ZONE 'Asia/Tokyo')::date`;
const thisHour = sql`date_trunc('hour', now())`;

async function countOne(db: Db, query: ReturnType<typeof sql>): Promise<number> {
  const [row] = rowsOf<{ n: number }>(await db.execute(query));
  return Number(row?.n ?? 0);
}

/**
 * 枠を取り合って負けたときの再試行の上限。
 * 負けるのは、別のリクエストが同じ日の自分の枠か同じ1時間の IP の枠を1つ埋めたとき。
 * なので負けは1つの区切りにつき最大で「1日の枠数 + 1時間の枠数」回で、その前に上限に当たって理由が決まる。
 * 再試行のあいだに毎時0分(や日付)をまたぐと、新しい区切りで数え直しになるので、2区切り分を見込む
 * (再試行は一瞬で終わるので、2回またぐことはない)。空き枠があるのに、負けが続いたせいで断ることはない。
 */
const MAX_ATTEMPTS = 2 * (VOTER_DAILY_CAP + IP_HOURLY_CAP) + 1;

/**
 * コメントを1件保存する。
 *
 * 上限は投票と同じ「枠」で守る: 同じ人はその日(JST)の 1〜10 番、同じ IP はその1時間(毎時0分区切り)の
 * 1〜20 番の枠のどれかを使い、同じ枠は二度使えない(`comments_voter_slot_uq` / `comments_ip_slot_uq`)。
 * 同時に届いて同じ空き枠を選んでも、先にコミットしたほうだけが入り、もう一方は弾かれて再試行する。
 * なので、どれだけ並行に届いても1日10件・1時間20件は超えない。
 * 30秒に1件の制限だけは目安(同時に届くと数件入ることがある。その分も1日の枠は使う)。
 */
export async function postComment(
  db: Db,
  input: CommentInput & { voterHash: string; ipHash: string },
): Promise<PostResult> {
  const { jellyfishId, nickname, body, voterHash, ipHash } = input;
  const recent = sql`select 1 from comments where voter_hash = ${voterHash} and created_at > now() - ${VOTER_INTERVAL_SEC} * interval '1 second'`;
  // 荒らし対策(#80)。入口(handleCommentPost)でも確かめるが、その後に管理者がブロックしても入らないよう、保存の条件にも入れる
  const blocked = sql`select 1 from comment_blocks where (kind = 'voter' and hash = ${voterHash}) or (kind = 'ip' and hash = ${ipHash})`;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const inserted = await db.execute(sql`
      insert into comments (jellyfish_id, nickname, body, voter_hash, ip_hash, voter_slot, ip_slot, posted_on, posted_hour)
      select ${jellyfishId}, ${nickname}, ${body}, ${voterHash}, ${ipHash}, slots.voter_slot, slots.ip_slot, ${today}, ${thisHour}
      from (
        select
          (select min(s) from generate_series(1, ${VOTER_DAILY_CAP}) s
            where not exists (select 1 from comments where voter_hash = ${voterHash} and posted_on = ${today} and voter_slot = s)) as voter_slot,
          (select min(s) from generate_series(1, ${IP_HOURLY_CAP}) s
            where not exists (select 1 from comments where ip_hash = ${ipHash} and posted_hour = ${thisHour} and ip_slot = s)) as ip_slot
      ) slots
      where slots.voter_slot is not null
        and slots.ip_slot is not null
        and not exists (${recent})
        and not exists (${blocked})
      on conflict do nothing
      returning id
    `);
    const [row] = rowsOf<{ id: number | string }>(inserted);
    if (row) {
      // INSERT の途中でブロックと一括削除が済んでいた場合、この行は消されずに残る。保存のあとにもう一度確かめて取り消す
      if ((await countOne(db, sql`select count(*)::int as n from (${blocked}) b`)) > 0) {
        await db.execute(sql`delete from comments where id = ${row.id}`);
        return { ok: false, reason: "blocked" };
      }
      return { ok: true, id: Number(row.id) };
    }

    // 入らなかった理由を、優先度の高い順に調べる
    if ((await countOne(db, sql`select count(*)::int as n from (${blocked}) b`)) > 0) return { ok: false, reason: "blocked" };
    if ((await countOne(db, sql`select count(*)::int as n from (${recent}) r`)) > 0) return { ok: false, reason: "too_fast" };
    const daily = await countOne(
      db,
      sql`select count(*)::int as n from comments where voter_hash = ${voterHash} and posted_on = ${today}`,
    );
    if (daily >= VOTER_DAILY_CAP) return { ok: false, reason: "daily_limit" };
    const hourly = await countOne(
      db,
      sql`select count(*)::int as n from comments where ip_hash = ${ipHash} and posted_hour = ${thisHour}`,
    );
    if (hourly >= IP_HOURLY_CAP) return { ok: false, reason: "ip_limit" };
    // どの上限にも当たっていない = 同時に届いた別のリクエストと枠を取り合って負けた。もう一度試す
  }
  // ここに来るのは、取り合いの途中で日付や時刻の区切りをまたいだときくらい。少し待てば書ける
  return { ok: false, reason: "too_fast" };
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

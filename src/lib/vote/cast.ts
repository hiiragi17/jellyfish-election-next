import { sql } from "drizzle-orm";
import type { Db } from "@/lib/db/queries";
import { rowsOf } from "@/lib/db/rows";
import { isVoteBlocked } from "./blocks";

/** 1人(Cookie)が1回の選挙で、1日(JST)に入れられる票数。 */
export const DAILY_VOTES = 3;
/** 同じ IP から1日に入る票数の上限。Cookie を消して繰り返す不正の歯止め(学校や会場の共有 IP を考えてゆるめ)。 */
export const IP_DAILY_CAP = 10;
/** 同じ IP から直近1分に入る票数の上限(連打の制限)。 */
export const IP_BURST_CAP = 5;

export type CastResult =
  | { ok: true; remaining: number }
  | { ok: false; reason: "daily_limit" | "ip_limit" | "too_fast"; remaining: number };

type Voter = { electionId: number; voterHash: string; ipHash: string };

const today = sql`(now() AT TIME ZONE 'Asia/Tokyo')::date`;

async function countOne(db: Db, query: ReturnType<typeof sql>): Promise<number> {
  const [row] = rowsOf<{ n: number }>(await db.execute(query));
  return Number(row?.n ?? 0);
}

/** 今日(JST)あと何票入れられるか。 */
export async function getRemainingVotes(db: Db, { electionId, voterHash }: Omit<Voter, "ipHash">) {
  const used = await countOne(
    db,
    sql`select count(*)::int as n from votes where election_id = ${electionId} and voter_hash = ${voterHash} and voted_on = ${today}`,
  );
  return Math.max(0, DAILY_VOTES - used);
}

/**
 * 枠を取り合って負けたときの再試行の上限。
 * 負けるのは、別のリクエストが同じ日の自分の枠か、同じ IP のその日の枠を1つ埋めたとき。
 * なので負けは1日につき最大で「1日の票数 + IP の1日の上限」回で、その前に上限に当たって理由が決まる。
 * 再試行のあいだに日付(JST の0時)をまたぐと数え直しになるので、2日分を見込む
 * (再試行は一瞬で終わるので、2回またぐことはない)。空き枠があるのに、負けが続いたせいで断ることはない。
 */
const MAX_ATTEMPTS = 2 * (DAILY_VOTES + IP_DAILY_CAP) + 1;

/**
 * 1票入れる。
 *
 * 上限は「枠」で守る: 1日の票は 1〜3 番の枠のどれかを使い、同じ枠は二度使えない
 * (`votes_voter_slot_uq` のユニーク制約)。同時に届いた2つのリクエストが同じ空き枠を選んでも、
 * 先にコミットしたほうだけが入り、もう一方は競合で弾かれて次の空き枠で再試行する。
 * なので、どれだけ並行に届いても 3票を超えない。IP の1日の上限も同じ仕組み。
 * 直近1分の連打の制限だけは目安(同時に届くと数票超えることがある)。
 */
export async function castVote(db: Db, voter: Voter & { jellyfishId: number }): Promise<CastResult> {
  const { electionId, voterHash, ipHash, jellyfishId } = voter;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    // ブロック中の回線は、上限に達したときと同じ応答にする(ブロックされたと気づいて、回線を替えられにくいように)。
    // 再試行のあいだに登録されることもあるので、毎回確かめる
    if (await isVoteBlocked(db, ipHash)) {
      const remaining = await getRemainingVotes(db, voter);
      return { ok: false, reason: remaining === 0 ? "daily_limit" : "ip_limit", remaining };
    }
    const inserted = await db.execute(sql`
      insert into votes (election_id, jellyfish_id, voter_hash, ip_hash, voter_slot, ip_slot)
      select ${electionId}, ${jellyfishId}, ${voterHash}, ${ipHash}, slots.voter_slot, slots.ip_slot
      from (
        select
          (select min(s) from generate_series(1, ${DAILY_VOTES}) s
            where not exists (select 1 from votes where election_id = ${electionId} and voter_hash = ${voterHash} and voted_on = ${today} and voter_slot = s)) as voter_slot,
          (select min(s) from generate_series(1, ${IP_DAILY_CAP}) s
            where not exists (select 1 from votes where election_id = ${electionId} and ip_hash = ${ipHash} and voted_on = ${today} and ip_slot = s)) as ip_slot
      ) slots
      where slots.voter_slot is not null
        and slots.ip_slot is not null
        and not exists (select 1 from vote_blocks where ip_hash = ${ipHash})
        and (select count(*) from votes where ip_hash = ${ipHash} and created_at > now() - interval '1 minute') < ${IP_BURST_CAP}
      on conflict do nothing
      returning id
    `);
    const remaining = await getRemainingVotes(db, voter);
    if (rowsOf(inserted).length > 0) return { ok: true, remaining };

    // 入らなかった理由を、優先度の高い順に調べる
    if (remaining === 0) return { ok: false, reason: "daily_limit", remaining };
    const ipToday = await countOne(
      db,
      sql`select count(*)::int as n from votes where election_id = ${electionId} and ip_hash = ${ipHash} and voted_on = ${today}`,
    );
    if (ipToday >= IP_DAILY_CAP) return { ok: false, reason: "ip_limit", remaining };
    const burst = await countOne(
      db,
      sql`select count(*)::int as n from votes where ip_hash = ${ipHash} and created_at > now() - interval '1 minute'`,
    );
    if (burst >= IP_BURST_CAP) return { ok: false, reason: "too_fast", remaining };
    // どの上限にも当たっていない = 同時に届いた別のリクエストと枠を取り合って負けた。もう一度試す
  }
  // ここに来るのは、取り合いの途中で日付を2回またぐような、まず起きない場合だけ。少し待てば入れられる
  return { ok: false, reason: "too_fast", remaining: await getRemainingVotes(db, voter) };
}

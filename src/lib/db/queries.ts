import { and, asc, count, desc, eq, gt, gte, lte, ne, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";
import { elections, jellyfishes, votes, type Jellyfish } from "./schema";

/** Neon(本番)と PGlite(テスト)のどちらでも使えるように、Drizzle の共通型で受ける。 */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

export type RankedJellyfish = {
  id: number;
  slug: string;
  name: string;
  summary: string;
  color: string;
  imageFile: string | null;
  imageAlt: string | null;
  votes: number;
  /** 順位。同票は同順位(1, 2, 2, 4 …) */
  rank: number;
};

/** 指定した回の票数の多い順(同票は sortOrder → id 順)。票ゼロのクラゲも含む。 */
export async function getRanking(db: Db, electionId: number, limit?: number): Promise<RankedJellyfish[]> {
  const voteCount = count(votes.id);
  const query = db
    .select({
      id: jellyfishes.id,
      slug: jellyfishes.slug,
      name: jellyfishes.name,
      summary: jellyfishes.summary,
      color: jellyfishes.color,
      imageFile: jellyfishes.imageFile,
      imageAlt: jellyfishes.imageAlt,
      votes: voteCount,
    })
    .from(jellyfishes)
    .leftJoin(votes, and(eq(votes.jellyfishId, jellyfishes.id), eq(votes.electionId, electionId)))
    .groupBy(jellyfishes.id)
    .orderBy(desc(voteCount), asc(jellyfishes.sortOrder), asc(jellyfishes.id));
  const rows = await (limit !== undefined ? query.limit(limit) : query);
  return withRanks(rows);
}

/** 並び済みの行に、同票は同順位で順位を付ける。 */
export function withRanks<T extends { votes: number }>(rows: T[]): (T & { rank: number })[] {
  let prevVotes: number | null = null;
  let prevRank = 0;
  return rows.map((row, i) => {
    const rank = row.votes === prevVotes ? prevRank : i + 1;
    prevVotes = row.votes;
    prevRank = rank;
    return { ...row, rank };
  });
}

/** 指定した回の総投票数。 */
export async function getTotalVotes(db: Db, electionId: number): Promise<number> {
  const [row] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(votes)
    .where(eq(votes.electionId, electionId));
  return row?.total ?? 0;
}

/** JST の今日の日付(`votes.voted_on` の既定値と同じ計算)。 */
const jstToday = sql`(now() AT TIME ZONE 'Asia/Tokyo')::date`;
/** 基準日。`today`(YYYY-MM-DD)を渡すと、何回照会しても同じ日付で判定できる(JST 0:00 をまたいでもずれない)。 */
const dayOf = (today?: string) => (today ? sql`${today}::date` : jstToday);

/** 今日(JST)が期間内の回。重なっていたら開始が新しいほう。なければ null(投票は受け付けない)。 */
export async function getActiveElection(db: Db, today?: string) {
  const day = dayOf(today);
  const [row] = await db
    .select()
    .from(elections)
    .where(and(lte(elections.startsOn, day), gte(elections.endsOn, day)))
    .orderBy(desc(elections.startsOn), desc(elections.id))
    .limit(1);
  return row ?? null;
}

/** クラゲ全件の slug(サイトマップ用。並び順)。 */
export async function getJellyfishSlugs(db: Db): Promise<string[]> {
  const rows = await db
    .select({ slug: jellyfishes.slug })
    .from(jellyfishes)
    .orderBy(asc(jellyfishes.sortOrder), asc(jellyfishes.id));
  return rows.map((r) => r.slug);
}

/** クラゲ全件(図鑑用。並び順)。 */
export async function getAllJellyfishes(db: Db): Promise<Jellyfish[]> {
  return db.select().from(jellyfishes).orderBy(asc(jellyfishes.sortOrder), asc(jellyfishes.id));
}

/** slug からクラゲを1件。なければ null。 */
export async function getJellyfishBySlug(db: Db, slug: string): Promise<Jellyfish | null> {
  const [row] = await db.select().from(jellyfishes).where(eq(jellyfishes.slug, slug)).limit(1);
  return row ?? null;
}

/** 同じ色のほかのクラゲ(並び順)。 */
export async function getRelatedJellyfishes(db: Db, jellyfish: Pick<Jellyfish, "id" | "color">): Promise<Jellyfish[]> {
  return db
    .select()
    .from(jellyfishes)
    .where(and(eq(jellyfishes.color, jellyfish.color), ne(jellyfishes.id, jellyfish.id)))
    .orderBy(asc(jellyfishes.sortOrder), asc(jellyfishes.id));
}

/**
 * 開票結果に出す回。開始済みの回のうち、いちばん新しいもの(開催中ならその回、終わっていれば直近の終了した回)。
 * まだ始まっていない回しかなければ null。`open` は、いま投票を受け付けているか(終了日を過ぎていない)。
 */
export async function getResultsElection(db: Db, today?: string) {
  const day = dayOf(today);
  const [row] = await db
    .select({ election: elections, open: sql<boolean>`${elections.endsOn} >= ${day}` })
    .from(elections)
    .where(lte(elections.startsOn, day))
    .orderBy(desc(elections.startsOn), desc(elections.id))
    .limit(1);
  return row ? { ...row.election, open: row.open } : null;
}

/** 開始済みの回すべて(新しい順)。過去の結果ページと回の切り替えに使う。`open` は getResultsElection と同じ。 */
export async function getStartedElections(db: Db, today?: string) {
  const day = dayOf(today);
  const rows = await db
    .select({ election: elections, open: sql<boolean>`${elections.endsOn} >= ${day}` })
    .from(elections)
    .where(lte(elections.startsOn, day))
    .orderBy(desc(elections.startsOn), desc(elections.id));
  return rows.map((r) => ({ ...r.election, open: r.open }));
}

/** まだ始まっていない回のうち、いちばん早く始まるもの。なければ null。 */
export async function getUpcomingElection(db: Db, today?: string) {
  const [row] = await db
    .select()
    .from(elections)
    .where(gt(elections.startsOn, dayOf(today)))
    .orderBy(asc(elections.startsOn), asc(elections.id))
    .limit(1);
  return row ?? null;
}

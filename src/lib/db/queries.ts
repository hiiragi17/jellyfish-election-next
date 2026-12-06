import { and, asc, count, desc, eq, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { jellyfishes, votes } from "./schema";

/** Neon(本番)と PGlite(テスト)のどちらでも使えるように、Drizzle の共通型で受ける。 */
export type Db = PgDatabase<PgQueryResultHKT, Record<string, never>>;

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

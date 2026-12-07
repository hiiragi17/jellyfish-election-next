import {
  getActiveElection,
  getJellyfishBySlug,
  getRanking,
  getRelatedJellyfishes,
  getResultsElection,
  type Db,
  type RankedJellyfish,
} from "@/lib/db/queries";
import type { Election, Jellyfish } from "@/lib/db/schema";

export type VotePageData =
  | { status: "open"; election: Election; items: RankedJellyfish[] }
  | { status: "closed" }
  | { status: "unavailable" };

/** 投票一覧ページに出すデータ。開催中の回がなければ closed、DB に繋がらなければ unavailable。 */
export async function loadVotePageData(getDatabase: () => Db): Promise<VotePageData> {
  try {
    const db = getDatabase();
    const election = await getActiveElection(db);
    if (!election) return { status: "closed" };
    return { status: "open", election, items: await getRanking(db, election.id) };
  } catch (error) {
    console.error("投票一覧のデータを読めませんでした", error);
    return { status: "unavailable" };
  }
}

export type DetailPageData =
  | {
      status: "found";
      jellyfish: Jellyfish;
      related: Jellyfish[];
      /** 開催中の回のときだけ。なければ投票はできず、票数・順位も出さない */
      current: { election: Election; votes: number; rank: number } | null;
    }
  | { status: "not_found" }
  | { status: "unavailable" };

/** クラゲ詳細ページに出すデータ。開催中の回があれば、そのときの票数と順位も付ける。 */
export async function loadDetailPageData(getDatabase: () => Db, slug: string): Promise<DetailPageData> {
  try {
    const db = getDatabase();
    const jellyfish = await getJellyfishBySlug(db, slug);
    if (!jellyfish) return { status: "not_found" };
    const [related, election] = await Promise.all([getRelatedJellyfishes(db, jellyfish), getActiveElection(db)]);
    if (!election) return { status: "found", jellyfish, related, current: null };
    const ranked = (await getRanking(db, election.id)).find((r) => r.id === jellyfish.id);
    return {
      status: "found",
      jellyfish,
      related,
      current: { election, votes: ranked?.votes ?? 0, rank: ranked?.rank ?? 0 },
    };
  } catch (error) {
    console.error("クラゲ詳細のデータを読めませんでした", error);
    return { status: "unavailable" };
  }
}

export type RankingPageData =
  | { status: "ready"; election: Election; open: boolean; items: RankedJellyfish[]; total: number }
  | { status: "empty" }
  | { status: "unavailable" };

/** 開票結果ページに出すデータ。開始済みの回がなければ empty、DB に繋がらなければ unavailable。 */
export async function loadRankingPageData(getDatabase: () => Db): Promise<RankingPageData> {
  try {
    const db = getDatabase();
    const election = await getResultsElection(db);
    if (!election) return { status: "empty" };
    const { open, ...rest } = election;
    // 順位と総票数は、同じ集計結果から出す(別々に数えると、間に入った票でずれる)
    const items = await getRanking(db, election.id);
    const total = items.reduce((sum, i) => sum + i.votes, 0);
    return { status: "ready", election: rest, open, items, total };
  } catch (error) {
    console.error("開票結果のデータを読めませんでした", error);
    return { status: "unavailable" };
  }
}

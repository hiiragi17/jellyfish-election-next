import {
  getActiveElection,
  getJellyfishBySlug,
  getRanking,
  getRelatedJellyfishes,
  getStartedElections,
  type Db,
  type RankedJellyfish,
} from "@/lib/db/queries";
import type { Election, Jellyfish } from "@/lib/db/schema";
import { daysBetween, jstToday } from "@/lib/election/period";

export type VotePageData =
  | { status: "open"; election: Election; items: RankedJellyfish[] }
  | { status: "closed" }
  | { status: "unavailable" };

/** 投票一覧ページに出すデータ。開催中の回がなければ closed、DB に繋がらなければ unavailable。 */
export async function loadVotePageData(getDatabase: () => Db, nowMs: number = Date.now()): Promise<VotePageData> {
  try {
    const db = getDatabase();
    const election = await getActiveElection(db, jstToday(nowMs));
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
export async function loadDetailPageData(
  getDatabase: () => Db,
  slug: string,
  nowMs: number = Date.now(),
): Promise<DetailPageData> {
  try {
    const db = getDatabase();
    const jellyfish = await getJellyfishBySlug(db, slug);
    if (!jellyfish) return { status: "not_found" };
    const [related, election] = await Promise.all([getRelatedJellyfishes(db, jellyfish), getActiveElection(db, jstToday(nowMs))]);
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

/** 回の切り替えに出す1件。`latest` は開始済みでいちばん新しい回(`/ranking` で見られる)。 */
export type RoundLink = { slug: string; title: string; latest: boolean };

export type RankingPageData =
  | {
      status: "ready";
      election: Election;
      open: boolean;
      /** 受付中の回の、開票(終了日の翌日)までの日数(最終日なら 1)。終わった回は null */
      daysToResult: number | null;
      items: RankedJellyfish[];
      total: number;
      /** 開始済みの回すべて(新しい順) */
      rounds: RoundLink[];
      /** いま投票を受け付けている回があるか(見ている回とは限らない) */
      voting: boolean;
    }
  | { status: "empty" }
  | { status: "not_found" }
  | { status: "unavailable" };

/**
 * 開票結果ページに出すデータ。`slug` を省くと、開始済みでいちばん新しい回。
 * 開始済みの回がなければ empty、その slug の開始済みの回がなければ not_found、DB に繋がらなければ unavailable。
 */
export async function loadRankingPageData(
  getDatabase: () => Db,
  slug?: string,
  nowMs: number = Date.now(),
): Promise<RankingPageData> {
  try {
    const db = getDatabase();
    // 回の一覧と受付中かどうかを、同じ日付で判定する(JST 0:00 をまたいでもずれない)
    const today = jstToday(nowMs);
    const [started, active] = await Promise.all([getStartedElections(db, today), getActiveElection(db, today)]);
    const chosen = slug === undefined ? started[0] : started.find((e) => e.slug === slug);
    if (!chosen) return { status: slug === undefined ? "empty" : "not_found" };
    const { open, ...election } = chosen;
    // 順位と総票数は、同じ集計結果から出す(別々に数えると、間に入った票でずれる)
    const items = await getRanking(db, election.id);
    const total = items.reduce((sum, i) => sum + i.votes, 0);
    const rounds = started.map((e, i) => ({ slug: e.slug, title: e.title, latest: i === 0 }));
    const daysToResult = open ? daysBetween(today, election.endsOn) + 1 : null;
    return { status: "ready", election, open, daysToResult, items, total, rounds, voting: active !== null };
  } catch (error) {
    console.error("開票結果のデータを読めませんでした", error);
    return { status: "unavailable" };
  }
}

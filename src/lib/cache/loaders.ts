import { listComments } from "@/lib/comments/comments";
import { getJellyfishBySlug } from "@/lib/db/queries";
import { getDb } from "@/lib/db";
import { jstToday, loadElectionStatus } from "@/lib/election/period";
import { loadTodayPhotos } from "@/lib/photos/today";
import { loadDetailPageData, loadRankingPageData, loadVotePageData } from "@/lib/vote/page-data";
import { loadTankPageData } from "@/lib/tank/page-data";
import { loadZukanPageData } from "@/lib/zukan/page-data";
import { cachedLoader, reviveCreatedAt } from "./cached";
import { CACHE_TAGS } from "./tags";

/**
 * 公開ページの読み取り(#68)。DB を毎回読まず、キャッシュから返す。
 *
 * - 書きこみ(投票・コメント・管理画面)のたびに、関係するタグのキャッシュを捨てる(src/lib/cache/tags.ts)。
 *   なので、秒数は「書きこみ以外で変わるもの」のための保険。長いほど DB を起こす回数が減る。
 * - 日付で変わるもの(開催中かどうか・今日のクラゲ)は、JST の日付をキーに入れる。0:00 をまたぐと別のキャッシュになる。
 * - DB に繋がらなかった結果はキャッシュしない(src/lib/cache/cached.ts)。
 */

const { jellyfish, elections, votes, comments } = CACHE_TAGS;
const VOTES_TTL = 300;
const LONG_TTL = 3600;

/** JST の今日(キャッシュのキー)。 */
const today = () => jstToday(Date.now());
/** キーの日付の 0:00(JST)。日付で判定する読み取りに、キャッシュの外の「いま」を持ちこまないため。 */
const startOf = (day: string) => Date.parse(`${day}T00:00:00+09:00`);

const isUnavailable = (r: { status: string } | { kind: string }) =>
  ("status" in r ? r.status : r.kind) === "unavailable";

const votePage = cachedLoader((day: string) => loadVotePageData(getDb, startOf(day)), ["vote-page"], {
  revalidate: VOTES_TTL,
  tags: [jellyfish, elections, votes],
  isFailure: isUnavailable,
  revive: reviveCreatedAt,
});
/** 投票一覧(`/vote`)。 */
export const getVotePageData = () => votePage(today());

const detailPage = cachedLoader((slug: string, day: string) => loadDetailPageData(getDb, slug, startOf(day)), ["detail-page"], {
  revalidate: VOTES_TTL,
  tags: [jellyfish, elections, votes],
  isFailure: isUnavailable,
  revive: reviveCreatedAt,
});
/** クラゲ詳細(`/vote/[slug]`)。 */
export const getDetailPageData = (slug: string) => detailPage(slug, today());

// slug を省いたとき(いちばん新しい回)は "" をキーにする(undefined は JSON のキーで null と区別できない)
const rankingPage = cachedLoader(
  (slug: string, day: string) => loadRankingPageData(getDb, slug === "" ? undefined : slug, startOf(day)),
  ["ranking-page"],
  { revalidate: VOTES_TTL, tags: [jellyfish, elections, votes], isFailure: isUnavailable, revive: reviveCreatedAt },
);
/** 開票結果(`/ranking`・`/ranking/[slug]`・トップの TOP3)。 */
export const getRankingPageData = (slug?: string) => rankingPage(slug ?? "", today());

const zukanPage = cachedLoader(() => loadZukanPageData(getDb), ["zukan-page"], {
  revalidate: LONG_TTL,
  tags: [jellyfish],
  isFailure: isUnavailable,
  revive: reviveCreatedAt,
});
/** クラゲ図鑑(`/jellyfish`)。 */
export const getZukanPageData = () => zukanPage();

const tankPage = cachedLoader(() => loadTankPageData(getDb), ["tank-page"], {
  revalidate: LONG_TTL,
  tags: [jellyfish],
  isFailure: isUnavailable,
});
/** 水槽づくり(`/tank`)。 */
export const getTankPageData = () => tankPage();

const electionStatus = cachedLoader((day: string) => loadElectionStatus(getDb, startOf(day)), ["election-status"], {
  revalidate: LONG_TTL,
  tags: [elections],
  isFailure: isUnavailable,
});
/** トップに出す回の状態。 */
export const getElectionStatus = () => electionStatus(today());

// 読めなかったときは空になる(他と違って目印がない)。空はキャッシュしない(写真のあるクラゲが0種のときも毎回読むだけ)
const todayPhotos = cachedLoader((day: string) => loadTodayPhotos(getDb, startOf(day)), ["today-photos"], {
  revalidate: LONG_TTL,
  tags: [jellyfish],
  isFailure: (photos) => photos.length === 0,
});
/** 今日のクラゲ(トップ)。 */
export const getTodayPhotos = () => todayPhotos(today());

const commentList = cachedLoader((jellyfishId: number) => listComments(getDb(), jellyfishId), ["comments"], {
  revalidate: LONG_TTL,
  tags: [comments],
  revive: reviveCreatedAt,
});
/** クラゲのコメント一覧。読めなければ例外(キャッシュはしない)。 */
export const getComments = (jellyfishId: number) => commentList(jellyfishId);

// 見つからないとき(null)もキャッシュする。追加されたら jellyfish タグで捨てる
const jellyfishBySlug = cachedLoader(async (slug: string) => (await getJellyfishBySlug(getDb(), slug)) ?? null, ["jellyfish"], {
  revalidate: LONG_TTL,
  tags: [jellyfish],
  revive: reviveCreatedAt,
});
/** slug のクラゲ1件(クラゲ詳細の OGP 画像)。読めなければ例外(キャッシュはしない)。 */
export const getJellyfish = (slug: string) => jellyfishBySlug(slug);

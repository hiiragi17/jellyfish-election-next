/**
 * 開票演出(#17)の発表順と間隔。サーバー(開票結果ページ)からも呼ぶので、クライアント部品とは分けておく。
 */

export type RevealItem = { id: number; slug: string; name: string; votes: number; color: string };
/** 同じ順位のクラゲ(同票なら複数)。発表は低い順位から */
export type RevealGroup = { rank: number; items: RevealItem[] };

/** 発表する順位(第10位から) */
export const REVEAL_FROM_RANK = 10;
/** ふつうの順位を1つめくる間隔 */
export const STEP_MS = 1300;
/** 第1位の前は、少しためる */
export const FIRST_PLACE_MS = 2600;
/** 開いてから最初の発表まで */
export const START_MS = 700;

/**
 * 開票結果(順位の昇順)から、発表する組を作る。第10位以内を、低い順位から並べる。
 * 票が入っていないクラゲは発表しない(0票は全員が同順位になり、何十匹も並んでしまう)。
 */
export function revealGroups(items: (RevealItem & { rank: number })[]): RevealGroup[] {
  const byRank = new Map<number, RevealItem[]>();
  for (const { rank, id, slug, name, votes, color } of items) {
    if (rank > REVEAL_FROM_RANK || votes === 0) continue;
    // 画面に渡すのは発表に使う項目だけ
    byRank.set(rank, [...(byRank.get(rank) ?? []), { id, slug, name, votes, color }]);
  }
  return [...byRank.entries()].sort((a, b) => b[0] - a[0]).map(([rank, list]) => ({ rank, items: list }));
}

/** 次の組を出すまでの時間。`shown` は出し終えた組の数 */
export function delayBefore(groups: RevealGroup[], shown: number): number {
  // 第1位は、最初の組(票が入ったのが1位だけの回)でも長めに待つ
  if (groups[shown]?.rank === 1) return FIRST_PLACE_MS;
  return shown === 0 ? START_MS : STEP_MS;
}

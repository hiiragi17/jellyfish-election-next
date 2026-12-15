import { MAX_EACH, MAX_TOTAL } from "./config";

/** 選んだクラゲ。slug → 匹数(1 以上)。0 匹の種は持たない。 */
export type Picks = Record<string, number>;

export function totalPicks(picks: Picks): number {
  return Object.values(picks).reduce((n, c) => n + c, 0);
}

/** 1匹ふやす。同じ種は MAX_EACH 匹、合計は MAX_TOTAL 匹まで(超えるときは何もしない)。 */
export function addPick(picks: Picks, slug: string): Picks {
  const now = picks[slug] ?? 0;
  if (now >= MAX_EACH || totalPicks(picks) >= MAX_TOTAL) return picks;
  return { ...picks, [slug]: now + 1 };
}

/** 1匹へらす。0 匹になった種は消す。いない種は何もしない。 */
export function removePick(picks: Picks, slug: string): Picks {
  const now = picks[slug];
  if (!now) return picks;
  const next = { ...picks };
  if (now <= 1) delete next[slug];
  else next[slug] = now - 1;
  return next;
}

export function canAdd(picks: Picks, slug: string): boolean {
  return (picks[slug] ?? 0) < MAX_EACH && totalPicks(picks) < MAX_TOTAL;
}

/** 選んだクラゲ(slug → 匹数)の操作(#91)。いつも新しい値を返し、元は書きかえない。 */
export type Picks = Readonly<Record<string, number>>;

export const MAX_TOTAL = 12;
export const MAX_EACH = 5;

/** 自分のプロパティだけ数える。slug が constructor などでも、継承された関数を匹数にしない。 */
export function countOf(picks: Picks, slug: string): number {
  return Object.hasOwn(picks, slug) ? picks[slug] : 0;
}

export function totalOf(picks: Picks): number {
  return Object.values(picks).reduce((n, c) => n + c, 0);
}

export function canAdd(picks: Picks, slug: string): boolean {
  return countOf(picks, slug) < MAX_EACH && totalOf(picks) < MAX_TOTAL;
}

/** 上限(合計12匹・同じ種5匹)を超えるときは、そのまま返す。 */
export function add(picks: Picks, slug: string): Picks {
  if (!canAdd(picks, slug)) return picks;
  return { ...picks, [slug]: countOf(picks, slug) + 1 };
}

/** 0 匹になった種は消す。いない種は、そのまま返す。 */
export function remove(picks: Picks, slug: string): Picks {
  const n = countOf(picks, slug);
  if (n === 0) return picks;
  const next = { ...picks };
  if (n <= 1) delete next[slug];
  else next[slug] = n - 1;
  return next;
}

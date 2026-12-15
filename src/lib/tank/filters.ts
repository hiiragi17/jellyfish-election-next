/**
 * 水槽のクラゲ一覧の絞り込み。クラゲ自体にカテゴリは持たせず、分類(綱)から表示用に引くだけ。
 * 元: design/mock/Tank.dc.html の FILTERS(モックは「鉢クラゲ」など、やさしい呼び名)。
 */
export type TankFilter = { key: string; label: string; taxClasses: readonly string[] | null };

export const TANK_FILTERS: readonly TankFilter[] = [
  { key: "all", label: "すべて", taxClasses: null },
  { key: "hachi", label: "鉢クラゲ", taxClasses: ["鉢虫綱"] },
  { key: "hydro", label: "ヒドロクラゲ", taxClasses: ["ヒドロ虫綱"] },
  { key: "kushi", label: "クシクラゲ", taxClasses: ["有触手綱", "無触手綱"] },
  { key: "hako", label: "箱・十文字", taxClasses: ["箱虫綱", "十文字クラゲ綱"] },
];

const GROUP_LABELS: Record<string, string> = {
  鉢虫綱: "鉢クラゲ",
  ヒドロ虫綱: "ヒドロクラゲ",
  有触手綱: "クシクラゲ",
  無触手綱: "クシクラゲ",
  箱虫綱: "箱クラゲ",
  十文字クラゲ綱: "十文字クラゲ",
};

/** カードに添える、やさしい呼び名。分類が分からない・知らない綱はそのまま(空なら空)。 */
export function groupLabel(taxClass: string | null): string {
  if (!taxClass) return "";
  return GROUP_LABELS[taxClass] ?? taxClass;
}

export function matchesFilter(filter: TankFilter, taxClass: string | null): boolean {
  return filter.taxClasses === null || (taxClass !== null && filter.taxClasses.includes(taxClass));
}

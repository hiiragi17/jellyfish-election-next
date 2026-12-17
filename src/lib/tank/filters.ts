/**
 * 「クラゲをえらぶ」の絞り込み(#93)。
 * クラゲ自体にカテゴリは持たせない決めごとなので、DB の分類(綱)を、見やすい呼び名に読みかえるだけ。
 */
export type TankFilterKey = "all" | "hachi" | "hydro" | "kushi" | "hako";

export const TANK_FILTERS: readonly { key: TankFilterKey; label: string; classes: readonly string[] | null }[] = [
  { key: "all", label: "すべて", classes: null },
  { key: "hachi", label: "鉢クラゲ", classes: ["鉢虫綱"] },
  { key: "hydro", label: "ヒドロクラゲ", classes: ["ヒドロ虫綱"] },
  { key: "kushi", label: "クシクラゲ", classes: ["有触手綱", "無触手綱"] },
  { key: "hako", label: "箱・十文字", classes: ["箱虫綱", "十文字クラゲ綱"] },
];

const GROUP_LABEL: Readonly<Record<string, string>> = {
  鉢虫綱: "鉢クラゲ",
  ヒドロ虫綱: "ヒドロクラゲ",
  有触手綱: "クシクラゲ",
  無触手綱: "クシクラゲ",
  箱虫綱: "箱クラゲ",
  十文字クラゲ綱: "十文字クラゲ",
};

/** カードに出す、なかまの呼び名。分類が分からなければ空。 */
export function groupLabel(taxClass: string | null): string {
  // taxClass は管理画面の自由入力。"__proto__" などの継承されたキーを拾わない
  const key = taxClass?.trim() ?? "";
  return Object.hasOwn(GROUP_LABEL, key) ? GROUP_LABEL[key] : "";
}

export function matchesFilter<T extends { taxClass: string | null }>(item: T, key: TankFilterKey): boolean {
  const f = TANK_FILTERS.find((x) => x.key === key);
  if (!f || f.classes === null) return true;
  return item.taxClass !== null && f.classes.includes(item.taxClass.trim());
}

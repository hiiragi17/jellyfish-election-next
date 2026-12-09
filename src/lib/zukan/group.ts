import type { Jellyfish } from "@/lib/db/schema";

export type ZukanGroup = {
  /** 見出しと、ページ内リンクの id に使う */
  key: string;
  taxClass: string | null;
  phylum: string | null;
  items: Jellyfish[];
};

/**
 * 綱を並べる順。刺胞動物門(傘の大きいものから)→ 有櫛動物門。
 * ここにない綱(管理画面で増えたもの)はこの後に、綱が空のものは最後に置く。
 */
export const CLASS_ORDER: readonly string[] = ["鉢虫綱", "箱虫綱", "十文字クラゲ綱", "ヒドロ虫綱", "有触手綱", "無触手綱"];

/** 綱が分からないクラゲをまとめる見出し。 */
export const UNKNOWN_CLASS = "分類を確かめ中";

/** 図鑑に出すため、綱ごとにまとめる。綱の中は、渡された順(並び順)のまま。 */
export function groupByClass(list: readonly Jellyfish[]): ZukanGroup[] {
  const groups = new Map<string, ZukanGroup>();
  for (const j of list) {
    const key = j.taxClass?.trim() || UNKNOWN_CLASS;
    let group = groups.get(key);
    if (!group) {
      group = { key, taxClass: j.taxClass?.trim() || null, phylum: j.phylum, items: [] };
      groups.set(key, group);
    }
    group.items.push(j);
  }
  const rank = (g: ZukanGroup) => {
    if (g.taxClass === null) return Number.MAX_SAFE_INTEGER;
    const i = CLASS_ORDER.indexOf(g.taxClass);
    return i === -1 ? CLASS_ORDER.length : i;
  };
  // sort は安定なので、CLASS_ORDER にない綱どうしは最初に出てきた順のまま
  return [...groups.values()].sort((a, b) => rank(a) - rank(b));
}

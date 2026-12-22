/** 投票一覧の「名前でさがす」と「並べ替え」(#140)。クライアントだけで動かす。 */

/**
 * 検索用にそろえる: 全角・半角、大文字・小文字、ひらがな・カタカナの違いを無視する
 * (「あかくらげ」でも「アカクラゲ」が見つかるように)。
 */
export function normalizeForSearch(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/\s+/g, "");
}

/** 名前に、さがす言葉(空白で区切った言葉の、すべて)が含まれるか。空なら全部あてはまる。 */
export function matchesQuery(name: string, query: string): boolean {
  const words = query
    .normalize("NFKC")
    .split(/\s+/)
    .map(normalizeForSearch)
    .filter(Boolean);
  if (words.length === 0) return true;
  const target = normalizeForSearch(name);
  return words.every((w) => target.includes(w));
}

export type VoteOrder = "ranking" | "kana";

/**
 * 並べ替える(元の配列は変えない)。
 * "ranking": 渡された順のまま(サーバーが、票の多い順で返す)。
 * "kana": 名前の50音順(同じ読みなら、渡された順)。票は、サーバーが返した時点のもので並べるので、投票しても、カードが動かない。
 */
export function sortItems<T extends { name: string }>(items: readonly T[], order: VoteOrder): T[] {
  if (order === "ranking") return [...items];
  const key = (t: T) => normalizeForSearch(t.name);
  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => key(a.item).localeCompare(key(b.item), "ja") || a.index - b.index)
    .map((x) => x.item);
}

import { describe, expect, it } from "vitest";
import { matchesQuery, normalizeForSearch, sortItems } from "./search";

describe("normalizeForSearch", () => {
  it("ひらがな・カタカナ・全角半角・大文字小文字・空白の違いを、そろえる", () => {
    expect(normalizeForSearch("アカクラゲ")).toBe(normalizeForSearch("あかくらげ"));
    expect(normalizeForSearch("ＡＢＣ")).toBe("abc");
    expect(normalizeForSearch(" ミズ クラゲ ")).toBe(normalizeForSearch("みずくらげ"));
    // 半角カタカナ
    expect(normalizeForSearch("ｱｶｸﾗｹﾞ")).toBe(normalizeForSearch("あかくらげ"));
  });
});

describe("matchesQuery", () => {
  it("空のさがす言葉は、すべてにあてはまる", () => {
    expect(matchesQuery("アカクラゲ", "")).toBe(true);
    expect(matchesQuery("アカクラゲ", "   ")).toBe(true);
  });

  it("ひらがなで、カタカナの名前が見つかる。名前の一部でも見つかる", () => {
    expect(matchesQuery("アカクラゲ", "あか")).toBe(true);
    expect(matchesQuery("アカクラゲ", "くらげ")).toBe(true);
    expect(matchesQuery("アカクラゲ", "ミズ")).toBe(false);
  });

  it("空白で区切ると、すべての言葉を含む名前だけ", () => {
    expect(matchesQuery("キタミズクラゲ", "きた ミズ")).toBe(true);
    expect(matchesQuery("キタミズクラゲ", "きた あか")).toBe(false);
  });

  it("全角の空白・全角英数字も扱える", () => {
    expect(matchesQuery("カラージェリーフィッシュ", "から　じぇりー")).toBe(true);
    expect(matchesQuery("カラージェリーフィッシュ", "ジェリー")).toBe(true);
  });
});

describe("sortItems", () => {
  const items = [
    { name: "ミズクラゲ", id: 1 },
    { name: "アカクラゲ", id: 2 },
    { name: "ウリクラゲ", id: 3 },
    { name: "あかくらげ", id: 4 },
  ];

  it("ranking は、渡された順のまま(元の配列は変えない)", () => {
    const sorted = sortItems(items, "ranking");
    expect(sorted.map((i) => i.id)).toEqual([1, 2, 3, 4]);
    expect(sorted).not.toBe(items);
  });

  it("kana は、50音順(ひらがな・カタカナを同じに扱い、同じ読みなら元の順)。元の配列は変えない", () => {
    const sorted = sortItems(items, "kana");
    expect(sorted.map((i) => i.id)).toEqual([2, 4, 3, 1]); // アカ(2)・あか(4)・ウリ・ミズ
    expect(items.map((i) => i.id)).toEqual([1, 2, 3, 4]);
  });
});

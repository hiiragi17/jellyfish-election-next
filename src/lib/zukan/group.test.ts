import { describe, expect, it } from "vitest";
import type { Jellyfish } from "@/lib/db/schema";
import { UNKNOWN_CLASS, groupByClass } from "./group";

let id = 0;
const jf = (name: string, taxClass: string | null, phylum: string | null = "刺胞動物門"): Jellyfish => ({
  id: ++id,
  slug: name,
  name,
  summary: "",
  description: "",
  scientificName: null,
  phylum,
  taxClass,
  taxOrder: null,
  family: null,
  genus: null,
  habitat: null,
  imageFile: null,
  imageAlt: null,
  color: "#ff9ecb",
  sortOrder: id,
  createdAt: new Date(0),
});

describe("groupByClass", () => {
  it("綱ごとにまとめ、決めた順(刺胞動物門 → 有櫛動物門)に並べる。綱の中は渡された順のまま", () => {
    const groups = groupByClass([
      jf("ウリ", "無触手綱", "有櫛動物門"),
      jf("ア", "ヒドロ虫綱"),
      jf("イ", "鉢虫綱"),
      jf("ウ", "ヒドロ虫綱"),
      jf("エ", "箱虫綱"),
    ]);
    expect(groups.map((g) => g.key)).toEqual(["鉢虫綱", "箱虫綱", "ヒドロ虫綱", "無触手綱"]);
    expect(groups[2].items.map((j) => j.name)).toEqual(["ア", "ウ"]);
    expect(groups[3].phylum).toBe("有櫛動物門");
  });

  it("決めた順にない綱はその後に、綱が空のものは最後にまとめる", () => {
    const groups = groupByClass([jf("ナゾ", null), jf("シン", "新しい綱"), jf("ハチ", "鉢虫綱"), jf("カラ", "  ")]);
    expect(groups.map((g) => g.key)).toEqual(["鉢虫綱", "新しい綱", UNKNOWN_CLASS]);
    expect(groups[2].items.map((j) => j.name)).toEqual(["ナゾ", "カラ"]);
    expect(groups[2].taxClass).toBeNull();
  });

  it("空なら空", () => {
    expect(groupByClass([])).toEqual([]);
  });
});

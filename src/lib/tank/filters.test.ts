import { describe, expect, it } from "vitest";
import { groupLabel, matchesFilter, TANK_FILTERS } from "./filters";

const f = (key: string) => TANK_FILTERS.find((x) => x.key === key)!;

describe("水槽の絞り込み", () => {
  it("「すべて」は分類が分からなくても通す", () => {
    expect(matchesFilter(f("all"), null)).toBe(true);
    expect(matchesFilter(f("all"), "鉢虫綱")).toBe(true);
  });

  it("綱でふりわける(クシは2つの綱、箱・十文字も2つの綱)", () => {
    expect(matchesFilter(f("hachi"), "鉢虫綱")).toBe(true);
    expect(matchesFilter(f("hachi"), "箱虫綱")).toBe(false);
    expect(matchesFilter(f("kushi"), "有触手綱")).toBe(true);
    expect(matchesFilter(f("kushi"), "無触手綱")).toBe(true);
    expect(matchesFilter(f("hako"), "十文字クラゲ綱")).toBe(true);
    expect(matchesFilter(f("hydro"), null)).toBe(false);
  });

  it("カードの呼び名", () => {
    expect(groupLabel("鉢虫綱")).toBe("鉢クラゲ");
    expect(groupLabel("無触手綱")).toBe("クシクラゲ");
    expect(groupLabel("知らない綱")).toBe("知らない綱");
    expect(groupLabel(null)).toBe("");
  });
});

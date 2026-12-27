// @vitest-environment node
import { describe, expect, it } from "vitest";
import { FORTUNES, draw, jstYear, parseDraw } from "./omikuji";

const SLUGS = ["mizu", "tako"];

describe("クラゲおみくじ", () => {
  it("年は JST の 0:00 で切り替わる", () => {
    expect(jstYear(Date.parse("2026-12-31T14:59:59Z"))).toBe("2026");
    expect(jstYear(Date.parse("2026-12-31T15:00:00Z"))).toBe("2027");
  });

  it("乱数の端から端まで、範囲内の相棒と運勢を選ぶ", () => {
    expect(draw(SLUGS, "2027", () => 0)).toEqual({ year: "2027", slug: "mizu", fortune: 0 });
    expect(draw(SLUGS, "2027", () => 0.9999)).toEqual({ year: "2027", slug: "tako", fortune: FORTUNES.length - 1 });
  });

  it("同じ年の保存は読み戻し、別の年・いないクラゲ・壊れた値は捨てる", () => {
    const saved = JSON.stringify({ year: "2027", slug: "tako", fortune: 1 });
    expect(parseDraw(saved, "2027", SLUGS)).toEqual({ year: "2027", slug: "tako", fortune: 1 });
    expect(parseDraw(saved, "2028", SLUGS)).toBeNull();
    expect(parseDraw(saved, "2027", ["mizu"])).toBeNull();
    for (const bad of [null, "", "{", "null", '{"year":"2027","slug":"tako","fortune":99}', '{"year":"2027","slug":"tako","fortune":1.5}']) {
      expect(parseDraw(bad, "2027", SLUGS)).toBeNull();
    }
  });
});

// @vitest-environment node
import { describe, expect, it } from "vitest";
import { FORTUNES, draw, jstYear } from "./omikuji";

const SLUGS = ["mizu", "tako"];

describe("クラゲおみくじ", () => {
  it("年は JST の 0:00 で切り替わる", () => {
    expect(jstYear(Date.parse("2026-12-31T14:59:59Z"))).toBe("2026");
    expect(jstYear(Date.parse("2026-12-31T15:00:00Z"))).toBe("2027");
  });

  it("乱数の端から端まで、範囲内の相棒と運勢を選ぶ", () => {
    expect(draw(SLUGS, "2027", undefined, () => 0)).toEqual({ year: "2027", slug: "mizu", fortune: 0 });
    expect(draw(SLUGS, "2027", undefined, () => 0.9999)).toEqual({ year: "2027", slug: "tako", fortune: FORTUNES.length - 1 });
  });

  it("相棒と運勢は、別々の乱数で選ぶ", () => {
    const values = [0.9999, 0];
    expect(draw(SLUGS, "2027", undefined, () => values.shift()!)).toEqual({ year: "2027", slug: "tako", fortune: 0 });
  });

  it("直前と同じクラゲは続けて出さない(1種しかなければ、それを出す)", () => {
    expect(draw(SLUGS, "2027", "mizu", () => 0).slug).toBe("tako");
    expect(draw(SLUGS, "2027", "tako", () => 0.9999).slug).toBe("mizu");
    expect(draw(["mizu"], "2027", "mizu", () => 0).slug).toBe("mizu");
  });
});

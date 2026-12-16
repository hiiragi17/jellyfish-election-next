import { describe, expect, it } from "vitest";
import { JELLYFISHES } from "@/lib/db/seed/jellyfishes";
import { FALLBACK_LOOK, KURAGE_DECOS, KURAGE_LOOKS, KURAGE_SHAPES, lookOf } from "./species";

describe("クラゲの見た目データ", () => {
  const seedSlugs = JELLYFISHES.map((j) => j.slug as string);
  const lookSlugs = Object.keys(KURAGE_LOOKS);

  it("DB(シード)にいる slug すべてに、見た目データがある", () => {
    expect(seedSlugs.filter((s) => !Object.hasOwn(KURAGE_LOOKS, s))).toEqual([]);
  });

  it("DB(シード)にいない slug の見た目データはない", () => {
    expect(lookSlugs.filter((s) => !seedSlugs.includes(s))).toEqual([]);
  });

  it("形・飾り・大きさ・色が正しい値", () => {
    for (const [slug, look] of Object.entries(KURAGE_LOOKS)) {
      expect(KURAGE_SHAPES, slug).toContain(look.shape);
      for (const d of look.deco) expect(KURAGE_DECOS, slug).toContain(d);
      expect([0, 1, 2, 3], slug).toContain(look.size);
      expect(look.color, slug).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it("見た目データのない slug は既定の見た目になる", () => {
    expect(lookOf("mizukurage").shape).toBe("moon");
    expect(lookOf("unknown-slug")).toBe(FALLBACK_LOOK);
    expect(lookOf("constructor")).toBe(FALLBACK_LOOK);
    expect(lookOf("__proto__")).toBe(FALLBACK_LOOK);
  });
});

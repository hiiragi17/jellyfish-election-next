// @vitest-environment node
import { describe, expect, it } from "vitest";
import { JELLYFISHES } from "@/lib/db/seed/jellyfishes";
import { TANK_SPECIES } from "./species";

describe("水槽の見た目データ", () => {
  it("本データのクラゲと slug が過不足なく対応する", () => {
    const seed = JELLYFISHES.map((j) => j.slug).sort();
    expect(Object.keys(TANK_SPECIES).sort()).toEqual(seed);
  });

  it("色は #rrggbb、飾りは知っている語だけ", () => {
    const known = new Set([
      "stripes",
      "spots",
      "yolk",
      "mane",
      "many",
      "hair",
      "cross",
      "core",
      "glow",
      "lobes",
      "horns",
      "rim-brown",
      "rim-violet",
      "tall",
      "flat",
    ]);
    for (const s of Object.values(TANK_SPECIES)) {
      expect(s.color).toMatch(/^#[0-9a-f]{6}$/);
      for (const w of s.deco.split(" ").filter(Boolean))
        expect(known.has(w)).toBe(true);
    }
  });
});

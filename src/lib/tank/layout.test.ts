import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG, type TankConfig } from "./config";
import { isAnchored, layoutDecorations, layoutFish } from "./layout";
import type { Picks } from "./picks";
import { TANK_SPECIES } from "./species";

const ORDER = Object.keys(TANK_SPECIES);
// 泳ぐ形(nettle, moon, comb, belt ほか)と、水面・底にいる形(float, disc, stalked, upside)を混ぜる
const PICKS: Picks = {
  mizukurage: 2,
  akakurage: 1,
  kabutokurage: 2,
  obikurage: 1,
  katsuonoeboshi: 1,
  ginkakurage: 1,
  asagaokurage: 1,
  sakasakurage: 1,
  andonkurage: 1,
  hanagasakurage: 1,
};
const cfg = (patch: Partial<TankConfig>): TankConfig => ({
  ...DEFAULT_CONFIG,
  ...patch,
});

describe("クラゲの配置", () => {
  it("同じ入力なら、何度やっても同じ並び", () => {
    for (const shape of ["wide", "round", "tall"] as const) {
      const c = cfg({ shape });
      expect(layoutFish(ORDER, PICKS, c)).toEqual(layoutFish(ORDER, PICKS, c));
    }
  });

  it("匹数ぶん置き、一覧にない slug は無視する", () => {
    const fish = layoutFish(ORDER, { ...PICKS, unknown: 3 }, DEFAULT_CONFIG);
    expect(fish).toHaveLength(12);
    expect(fish.some((f) => f.slug === "unknown")).toBe(false);
  });

  it("選んでいなければ空", () => {
    expect(layoutFish(ORDER, {}, DEFAULT_CONFIG)).toEqual([]);
  });

  it("水面・底の形はとどまり、top か bottom のどちらかだけ持つ", () => {
    for (const f of layoutFish(ORDER, PICKS, DEFAULT_CONFIG)) {
      const anchored = isAnchored(TANK_SPECIES[f.slug].shape);
      expect(f.stay).toBe(anchored);
      expect((f.top === undefined) !== (f.bottom === undefined)).toBe(true);
    }
  });

  it("まるい水槽では、どのクラゲも円の内側におさまる", () => {
    for (const sand of [true, false]) {
      for (const f of layoutFish(ORDER, PICKS, cfg({ shape: "round", sand }))) {
        const h = f.width * 1.4;
        const top = f.top ?? 100 - (f.bottom as number) - h;
        const corners = [
          [f.left, top],
          [f.left + f.width, top],
          [f.left, top + h],
          [f.left + f.width, top + h],
        ];
        for (const [cx, cy] of corners)
          expect(Math.hypot(cx - 50, cy - 50)).toBeLessThan(50);
      }
    }
  });

  it("ゆっくりにすると周期が長くなり、水の色で光り方が変わる", () => {
    const a = layoutFish(ORDER, PICKS, cfg({ slow: false }));
    const b = layoutFish(ORDER, PICKS, cfg({ slow: true }));
    expect(b.every((f, i) => f.duration > a[i].duration)).toBe(true);
    const night = layoutFish(ORDER, PICKS, cfg({ water: "night" }));
    const day = layoutFish(ORDER, PICKS, cfg({ water: "day" }));
    expect(night[0].glow).toBeGreaterThan(day[0].glow);
  });
});

describe("飾りの配置", () => {
  it("設定で数が変わる", () => {
    const none = layoutDecorations(
      cfg({
        bubbles: "none",
        weed: false,
        sand: false,
        coral: false,
        snow: false,
      }),
    );
    expect(none.bubbles).toHaveLength(0);
    expect(none.weeds).toHaveLength(0);
    expect(none.rocks).toHaveLength(0);
    expect(layoutDecorations(cfg({ bubbles: "some" })).bubbles).toHaveLength(9);
    expect(layoutDecorations(cfg({ bubbles: "many" })).bubbles).toHaveLength(
      22,
    );
    expect(
      layoutDecorations(cfg({ bubbles: "some", airStone: true })).bubbles,
    ).toHaveLength(21);
    expect(layoutDecorations(cfg({ snow: true })).snow).toHaveLength(18);
    expect(layoutDecorations(cfg({ coral: true })).corals).toHaveLength(2);
  });

  it("まるい水槽は水草が 3 本、飾りがまん中寄り", () => {
    expect(layoutDecorations(cfg({ shape: "wide" })).weeds).toHaveLength(4);
    const round = layoutDecorations(
      cfg({ shape: "round", coral: true, snow: true }),
    );
    expect(round.weeds).toHaveLength(3);
    for (const c of round.corals) expect(c.left).toBeGreaterThanOrEqual(26);
    for (const s of round.snow) expect(s.left).toBeGreaterThanOrEqual(14);
  });
});

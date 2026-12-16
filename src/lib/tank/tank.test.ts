import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_TANK_CONFIG, MAX_TANK_NAME_LENGTH, normalizeConfig, tankTitle } from "./config";
import { decorate, placeFish } from "./layout";
import { KURAGE_LOOKS } from "./species";
import { MAX_EACH, MAX_TOTAL, add, canAdd, remove, totalOf, type Picks } from "./selection";

const ORDER = Object.keys(KURAGE_LOOKS);

describe("選択(add / remove)", () => {
  it("1匹ずつ増やせる", () => {
    expect(add({}, "mizukurage")).toEqual({ mizukurage: 1 });
    expect(add({ mizukurage: 1 }, "mizukurage")).toEqual({ mizukurage: 2 });
  });

  it("同じ種は5匹まで", () => {
    let p: Picks = {};
    for (let i = 0; i < 9; i++) p = add(p, "mizukurage");
    expect(p).toEqual({ mizukurage: MAX_EACH });
    expect(canAdd(p, "mizukurage")).toBe(false);
  });

  it("合計は12匹まで(上限のときは同じ値を返す)", () => {
    const slugs = ORDER.slice(0, 3);
    let p: Picks = {};
    for (const s of slugs) for (let i = 0; i < 4; i++) p = add(p, s);
    expect(totalOf(p)).toBe(MAX_TOTAL);
    expect(add(p, ORDER[5])).toBe(p);
  });

  it("減らして 0 匹になった種は消す", () => {
    const p = remove({ a: 1, b: 2 }, "a");
    expect(p).toEqual({ b: 2 });
    expect("a" in p).toBe(false);
    expect(remove(p, "b")).toEqual({ b: 1 });
  });

  it("いない種を減らしても変わらない。元の値は書きかえない", () => {
    const p = { a: 1 };
    expect(remove(p, "zzz")).toBe(p);
    add(p, "a");
    expect(p).toEqual({ a: 1 });
  });

  it("slug が constructor のような継承名でも、0 匹から足せて、減らしても壊れない", () => {
    const empty: Picks = {};
    expect(canAdd(empty, "constructor")).toBe(true);
    expect(add(empty, "constructor")).toEqual({ constructor: 1 });
    expect(remove(empty, "constructor")).toBe(empty);
    expect(remove({ constructor: 2 }, "constructor")).toEqual({ constructor: 1 });
    expect(totalOf(add(empty, "toString"))).toBe(1);
  });
});

describe("配置(placeFish)", () => {
  const picks: Picks = { mizukurage: 3, akakurage: 2, katsuonoeboshi: 1, sakasakurage: 1, obikurage: 1, asagaokurage: 1, ginkakurage: 1 };
  const base = { water: "deep", sand: true, slow: false } as const;

  it("同じ入力なら、必ず同じ並びになる", () => {
    for (const shape of ["wide", "round", "tall"] as const) {
      expect(placeFish(picks, ORDER, { ...base, shape })).toEqual(placeFish(picks, ORDER, { ...base, shape }));
    }
  });

  it("選んだ匹数ぶんだけ並ぶ。順番は order に従う", () => {
    const f = placeFish(picks, ORDER, { ...base, shape: "wide" });
    expect(f).toHaveLength(totalOf(picks));
    expect(f.map((x) => x.index)).toEqual([...f.keys()]);
    expect(placeFish({}, ORDER, { ...base, shape: "wide" })).toEqual([]);
  });

  it("水面・底のクラゲは stay、そのほかは swim", () => {
    const f = placeFish(picks, ORDER, { ...base, shape: "wide" });
    const motion = (slug: string) => f.find((x) => x.slug === slug)!.motion;
    expect(motion("katsuonoeboshi")).toBe("stay");
    expect(motion("ginkakurage")).toBe("stay");
    expect(motion("sakasakurage")).toBe("stay");
    expect(motion("asagaokurage")).toBe("stay");
    expect(motion("mizukurage")).toBe("swim");
  });

  it("ゆっくりにすると周期が長くなる", () => {
    const a = placeFish(picks, ORDER, { ...base, shape: "wide" });
    const b = placeFish(picks, ORDER, { ...base, shape: "wide", slow: true });
    a.forEach((x, i) => expect(b[i].duration).toBeGreaterThan(x.duration));
  });

  it("普通はゆっくりより周期が短く、振れ幅が大きい。ゆっくりが今までの普通の動き", () => {
    const normal = placeFish(picks, ORDER, { ...base, shape: "wide", slow: false });
    const slow = placeFish(picks, ORDER, { ...base, shape: "wide", slow: true });
    normal.forEach((x, i) => {
      expect(x.duration).toBeLessThan(slow[i].duration);
      expect(Math.abs(x.sx)).toBeGreaterThan(Math.abs(slow[i].sx));
      expect(x.sy).toBeGreaterThan(slow[i].sy);
    });
    // ゆっくりの周期は、これまでの普通(34〜53秒)の範囲
    slow.forEach((x) => {
      expect(x.duration).toBeGreaterThanOrEqual(34);
      expect(x.duration).toBeLessThanOrEqual(53);
    });
  });

  it("泳ぐクラゲは、水面から底まで散らばり、上に固まらない(横長・たて長)", () => {
    const many: Picks = { mizukurage: 6, akakurage: 6 };
    for (const shape of ["wide", "tall"] as const) {
      for (const sand of [true, false]) {
        const tops = placeFish(many, ORDER, { ...base, sand, shape })
          .filter((f) => f.motion === "swim")
          .map((f) => f.top!);
        expect(tops).toHaveLength(12);
        const heightRatio = shape === "wide" ? 0.5 : 4 / 3;
        const sorted = [...tops].sort((a, b) => a - b);
        // 下の半分にも、同じくらい入る
        const lowerHalf = tops.filter((t) => t > 40).length;
        expect(lowerHalf).toBeGreaterThanOrEqual(4);
        // 上端から下端までの幅が広い
        expect(sorted[sorted.length - 1] - sorted[0]).toBeGreaterThan(45);
        // 底(砂)に食い込まない
        for (const f of placeFish(many, ORDER, { ...base, sand, shape }).filter((x) => x.motion === "swim")) {
          expect(f.top! + (f.width * 1.4) / heightRatio).toBeLessThanOrEqual(100 - (sand ? 14 : 8) + 0.001);
        }
      }
    }
  });

  it("まるい水槽では、全クラゲが円の内側に入る(泳ぎの振れ幅を含めない位置で確かめる)", () => {
    const full: Picks = { obikurage: 5, echizenkurage: 5, kitayuureikurage: 2 };
    // 泳ぐ種を最大の12匹まで(いちばん大きい形を含める)
    for (const p of [picks, full]) {
      for (const sand of [true, false]) {
        for (const f of placeFish(p, ORDER, { ...base, sand, shape: "round" })) {
          const h = f.width * 1.4;
          const top = f.top ?? 100 - (f.bottom ?? 0) - h;
          const corners = [
            [f.left, top],
            [f.left + f.width, top],
            [f.left, top + h],
            [f.left + f.width, top + h],
          ];
          for (const [cx, cy] of corners) {
            expect(Math.hypot(cx - 50, cy - 50), `${f.slug} #${f.index}`).toBeLessThanOrEqual(50);
          }
        }
      }
    }
  });
});

describe("飾り(decorate)", () => {
  const on = { ...DEFAULT_TANK_CONFIG, airStone: true, snow: true, coral: true, bubbles: "many" as const };

  it("泡の数は、なし 0 / すこし 9 / たくさん 22。エアストーンで 12 増える", () => {
    expect(decorate({ ...on, airStone: false, bubbles: "none" }).bubbles).toHaveLength(0);
    expect(decorate({ ...on, airStone: false, bubbles: "some" }).bubbles).toHaveLength(9);
    expect(decorate({ ...on, airStone: false }).bubbles).toHaveLength(22);
    expect(decorate(on).bubbles).toHaveLength(34);
  });

  it("オフの飾りは出さない", () => {
    const d = decorate({ ...DEFAULT_TANK_CONFIG, weed: false, sand: false, coral: false, snow: false, airStone: false, bubbles: "none" });
    expect(d).toMatchObject({ bubbles: [], snow: [], weeds: [], corals: [], rocks: [] });
  });

  it("まるい水槽は底の飾りを中央寄せ(水草3本、26〜74%)", () => {
    const d = decorate({ ...on, shape: "round" });
    expect(d.weeds).toHaveLength(3);
    for (const w of [...d.weeds, ...d.corals, ...d.rocks]) {
      expect(w.left).toBeGreaterThanOrEqual(26);
      expect(w.left).toBeLessThanOrEqual(74);
    }
    expect(decorate({ ...on, shape: "wide" }).weeds).toHaveLength(4);
  });

  it("同じ入力なら同じ結果", () => {
    expect(decorate(on)).toEqual(decorate(on));
  });
});

describe("設定", () => {
  it("壊れた値は既定に戻し、名前は長さを切る", () => {
    expect(normalizeConfig(null)).toEqual(DEFAULT_TANK_CONFIG);
    expect(normalizeConfig({ shape: "square", water: 3, rays: "yes" })).toEqual(DEFAULT_TANK_CONFIG);
    expect(normalizeConfig({ shape: "round", water: "day", rays: false }).shape).toBe("round");
    expect(normalizeConfig({ name: "あ".repeat(50) }).name).toHaveLength(MAX_TANK_NAME_LENGTH);
    // 絵文字(2単位)が20文字目で切れても、半端な文字を残さない
    const split = normalizeConfig({ name: "あ".repeat(19) + "🪼" }).name;
    expect(split).toBe("あ".repeat(19));
    expect(split.isWellFormed()).toBe(true);
    // ちょうど収まる・短い名前は、そのまま
    expect(normalizeConfig({ name: "あ".repeat(18) + "🪼" }).name).toBe("あ".repeat(18) + "🪼");
    expect(normalizeConfig({ name: "あ".repeat(20) }).name).toBe("あ".repeat(20));
  });

  it("名前が空なら既定の名前", () => {
    expect(tankTitle("  ")).toBe("わたしのクラゲ水槽");
    expect(tankTitle("ゆらゆら")).toBe("ゆらゆら");
  });
});

describe("UI に依存しない", () => {
  it("lib/tank は react を import しない", () => {
    const dir = __dirname;
    for (const f of readdirSync(dir).filter((n) => n.endsWith(".ts") && !n.endsWith(".test.ts"))) {
      expect(readFileSync(path.join(dir, f), "utf8"), f).not.toMatch(/from ["']react/);
    }
  });
});

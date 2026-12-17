import { describe, expect, it } from "vitest";
import { DEFAULT_TANK_CONFIG, MAX_TANK_NAME_LENGTH } from "./config";
import { decodeShare, encodeShare, tankShareText, tankShareUrl } from "./share";

const SLUGS = ["mizukurage", "akakurage", "kabutokurage", "bell-jelly"];
const state = {
  picks: { mizukurage: 2, akakurage: 1 },
  config: { ...DEFAULT_TANK_CONFIG, shape: "round" as const, water: "black" as const, bubbles: "many" as const, coral: true, snow: true, slow: true, showNames: true, sand: false, name: "ゆらゆら.水槽" },
};

describe("共有リンクの作成と解読", () => {
  it("作ったものを、そのまま戻せる(名前に . が入っていても)", () => {
    expect(decodeShare(encodeShare(state), SLUGS)).toEqual(state);
  });

  it("既定の設定も戻せる", () => {
    const s = { picks: { "bell-jelly": 1 }, config: DEFAULT_TANK_CONFIG };
    expect(decodeShare(encodeShare(s), SLUGS)).toEqual(s);
  });

  it("クラゲが1匹もないときは、リンクを作らない", () => {
    expect(encodeShare({ picks: {}, config: DEFAULT_TANK_CONFIG })).toBeNull();
    expect(tankShareUrl("https://x.test", { picks: {}, config: DEFAULT_TANK_CONFIG })).toBeNull();
  });

  it("共有できない slug(使える文字の外)は、リンクに入れない", () => {
    const t = encodeShare({ picks: { "a.b": 1, mizukurage: 1 }, config: DEFAULT_TANK_CONFIG });
    expect(decodeShare(t, SLUGS)?.picks).toEqual({ mizukurage: 1 });
    expect(encodeShare({ picks: { "a.b": 1 }, config: DEFAULT_TANK_CONFIG })).toBeNull();
  });

  it.each([null, undefined, "", "x", "2.0000.mizukurage~1.", "1.000.mizukurage~1.", "1.0000.mizukurage.", "1.0000.mizukurage~x.", "1.0000.mizukurage~1_mizukurage~1.", "1.0000.~1.", "1.0000..", "1.0000.mizukurage~1"])("壊れたリンク(%s)は null", (raw) => {
    expect(decodeShare(raw, SLUGS)).toBeNull();
  });

  it("知らない slug だけを捨て、全部知らなければ null", () => {
    expect(decodeShare("1.0000.mizukurage~1_gone~2.", SLUGS)?.picks).toEqual({ mizukurage: 1 });
    expect(decodeShare("1.0000.gone~2.", SLUGS)).toBeNull();
  });

  it.each([
    ["同じ種が5匹をこえる", "1.0000.mizukurage~6."],
    ["合計が12匹をこえる", "1.0000.mizukurage~5_akakurage~5_kabutokurage~3."],
    ["0匹", "1.0000.mizukurage~0."],
  ])("上限を超えるリンク(%s)は、水槽にしない", (_, raw) => {
    expect(decodeShare(raw, SLUGS)).toBeNull();
  });

  it("範囲外の形・色・泡の番号は、既定に直す", () => {
    const s = decodeShare("1.9990.mizukurage~1.", SLUGS)!;
    expect(s.config.shape).toBe(DEFAULT_TANK_CONFIG.shape);
    expect(s.config.water).toBe(DEFAULT_TANK_CONFIG.water);
    expect(s.config.bubbles).toBe(DEFAULT_TANK_CONFIG.bubbles);
  });

  it("名前は 20 文字までに切る(読み込み側でも)", () => {
    const long = "あ".repeat(50);
    expect(decodeShare(`1.0000.mizukurage~1.${long}`, SLUGS)?.config.name).toHaveLength(MAX_TANK_NAME_LENGTH);
  });

  it("世代(gen)や、決めた形の外の値は入らない", () => {
    expect(encodeShare(state)).not.toMatch(/gen/);
  });

  it("12匹・長い名前でも、リンクが長くなりすぎない", () => {
    const slugs = Array.from({ length: 12 }, (_, i) => `jellyfish-species-${String(i).padStart(2, "0")}`);
    const picks = Object.fromEntries(slugs.map((s) => [s, 1]));
    const url = tankShareUrl("https://jellyfish-election.example", { picks, config: { ...DEFAULT_TANK_CONFIG, name: "水".repeat(MAX_TANK_NAME_LENGTH) } })!;
    expect(url.length).toBeLessThan(800);
    expect(decodeShare(new URL(url).searchParams.get("t"), slugs)?.picks).toEqual(picks);
  });
});

describe("共有の文面", () => {
  it("名前があれば入れ、なければ入れない", () => {
    expect(tankShareText("ゆらゆら")).toBe("わたしのクラゲ水槽「ゆらゆら」をつくりました! #クラゲ総選挙");
    expect(tankShareText("  ")).toBe("わたしのクラゲ水槽をつくりました! #クラゲ総選挙");
  });
});

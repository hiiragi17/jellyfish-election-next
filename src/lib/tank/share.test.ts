import { describe, expect, it } from "vitest";
import { DEFAULT_TANK_CONFIG, MAX_TANK_NAME_LENGTH } from "./config";
import { decodeShare, encodeShare, tankShareText, tankShareUrl } from "./share";

const CATALOG = [
  { id: 1, slug: "mizukurage" },
  { id: 2, slug: "akakurage" },
  { id: 23, slug: "kabutokurage" },
  { id: 100, slug: "bell-jelly" },
];
/** 組み立て用。クラゲ 1 つぶんの `id × 16 + 匹数`(36 進) */
const item = (id: number, n: number) => (id * 16 + n).toString(36);
const nameOf = (name: string) => Buffer.from(name).toString("base64url");
const state = {
  picks: { mizukurage: 2, akakurage: 1 },
  config: { ...DEFAULT_TANK_CONFIG, shape: "round" as const, water: "black" as const, bubbles: "many" as const, coral: true, snow: true, slow: true, showNames: true, sand: false, name: "ゆらゆら.水槽" },
};

describe("共有リンクの作成と解読", () => {
  it("作ったものを、そのまま戻せる(名前に . や記号が入っていても)", () => {
    expect(decodeShare(encodeShare(state, CATALOG), CATALOG)).toEqual(state);
    const odd = { ...state, config: { ...state.config, name: "a.b/c+d=e 🪼" } };
    expect(decodeShare(encodeShare(odd, CATALOG), CATALOG)).toEqual(odd);
  });

  it("既定の設定も戻せる(名前が空でも)", () => {
    const s = { picks: { "bell-jelly": 1 }, config: DEFAULT_TANK_CONFIG };
    expect(decodeShare(encodeShare(s, CATALOG), CATALOG)).toEqual(s);
  });

  it("名前が空のリンクは、末尾を「.」にしない(X などはリンクの末尾の「.」を切ることがある)", () => {
    const s = { picks: { mizukurage: 1, akakurage: 1 }, config: DEFAULT_TANK_CONFIG };
    const t = encodeShare(s, CATALOG)!;
    expect(t.endsWith(".")).toBe(false);
    expect(t.split(".")).toHaveLength(3);
    expect(tankShareUrl("https://x.test", s, CATALOG)!.endsWith(".")).toBe(false);
    // 名前があるときも、「.」で終わらない(名前は base64url の文字だけ)
    const named = encodeShare({ ...s, config: { ...s.config, name: "a.b/c" } }, CATALOG)!;
    expect(named.endsWith(".")).toBe(false);
  });

  it("末尾に「.」が1つあっても、なくても読める(古い形・切られた・足されたリンク)", () => {
    const s = { picks: { mizukurage: 1 }, config: { ...DEFAULT_TANK_CONFIG, name: "" } };
    const t = encodeShare(s, CATALOG)!;
    expect(decodeShare(t, CATALOG)).toEqual(s);
    expect(decodeShare(`${t}.`, CATALOG)).toEqual(s);
    const named = { ...s, config: { ...s.config, name: "うみ" } };
    const tn = encodeShare(named, CATALOG)!;
    expect(decodeShare(tn, CATALOG)).toEqual(named);
    expect(decodeShare(`${tn}.`, CATALOG)).toEqual(named);
  });

  it("クラゲが1匹もないときは、リンクを作らない", () => {
    expect(encodeShare({ picks: {}, config: DEFAULT_TANK_CONFIG }, CATALOG)).toBeNull();
    expect(tankShareUrl("https://x.test", { picks: {}, config: DEFAULT_TANK_CONFIG }, CATALOG)).toBeNull();
  });

  it("対応表にない種は、リンクに入れない", () => {
    const t = encodeShare({ picks: { gone: 1, mizukurage: 1 }, config: DEFAULT_TANK_CONFIG }, CATALOG);
    expect(decodeShare(t, CATALOG)?.picks).toEqual({ mizukurage: 1 });
    expect(encodeShare({ picks: { gone: 1 }, config: DEFAULT_TANK_CONFIG }, CATALOG)).toBeNull();
  });

  it("種は slug でなく id で指す。slug が変わっても同じ種のまま、slug が使い回されても別の種にならない", () => {
    const t = encodeShare({ picks: { mizukurage: 2 }, config: DEFAULT_TANK_CONFIG }, CATALOG)!;
    // slug を付け替えた(id は同じ)
    expect(decodeShare(t, [{ id: 1, slug: "aurelia" }])?.picks).toEqual({ aurelia: 2 });
    // 元の slug が別の種(id 7)に使い回された。リンクの指す id 1 はもうない
    expect(decodeShare(t, [{ id: 7, slug: "mizukurage" }])).toBeNull();
  });

  it.each([
    ["null", null],
    ["undefined", undefined],
    ["空", ""],
    ["途中まで", "x"],
    ["古い形", "1.0000.mizukurage~1."],
    ["区切りが足りない", `2.0000`],
    ["区切りが多い", `2.0000.${item(1, 1)}..`],
    ["区切りが多い(3つ)", `2.0000.${item(1, 1)}...`],
    ["区切りが多い(名前つき)", `2.0000.${item(1, 1)}.YQ..`],
    ["設定が短い", `2.000.${item(1, 1)}.`],
    ["クラゲが読めない", "2.0000.%%.".concat("")],
    ["同じ種が2回", `2.0000.${item(1, 1)}-${item(1, 2)}.`],
    ["名前が壊れている", `2.0000.${item(1, 1)}.!!!`],
    ["名前が UTF-8 でない", `2.0000.${item(1, 1)}.${Buffer.from([0xff, 0xfe]).toString("base64url")}`],
    ["名前の長さが半端", `2.0000.${item(1, 1)}.A`],
  ])("壊れたリンク(%s)は null", (_, raw) => {
    expect(decodeShare(raw, CATALOG)).toBeNull();
  });

  it("知らない id だけを捨て、全部知らなければ null", () => {
    expect(decodeShare(`2.0000.${item(1, 1)}-${item(999, 2)}.`, CATALOG)?.picks).toEqual({ mizukurage: 1 });
    expect(decodeShare(`2.0000.${item(999, 2)}.`, CATALOG)).toBeNull();
  });

  it.each([
    ["同じ種が5匹をこえる", `2.0000.${item(1, 6)}.`],
    ["合計が12匹をこえる", `2.0000.${item(1, 5)}-${item(2, 5)}-${item(23, 3)}.`],
    ["0匹", `2.0000.${item(1, 0)}.`],
  ])("上限を超えるリンク(%s)は、水槽にしない", (_, raw) => {
    expect(decodeShare(raw, CATALOG)).toBeNull();
  });

  it("範囲外の形・色・泡の番号は、既定に直す", () => {
    const s = decodeShare(`2.9990.${item(1, 1)}.`, CATALOG)!;
    expect(s.config.shape).toBe(DEFAULT_TANK_CONFIG.shape);
    expect(s.config.water).toBe(DEFAULT_TANK_CONFIG.water);
    expect(s.config.bubbles).toBe(DEFAULT_TANK_CONFIG.bubbles);
  });

  it("名前は 20 文字までに切る(読み込み側でも)", () => {
    const long = "あ".repeat(50);
    expect(decodeShare(`2.0000.${item(1, 1)}.${nameOf(long)}`, CATALOG)?.config.name).toHaveLength(MAX_TANK_NAME_LENGTH);
  });

  it("世代(gen)や、決めた形の外の値は入らない", () => {
    expect(encodeShare(state, CATALOG)).not.toMatch(/gen/);
  });

  it("12匹・長い名前でも、リンクは短い(以前の形は約390文字)", () => {
    const catalog = Array.from({ length: 12 }, (_, i) => ({ id: i + 1, slug: `jellyfish-species-${String(i).padStart(2, "0")}` }));
    const picks = Object.fromEntries(catalog.map((j) => [j.slug, 1]));
    const url = tankShareUrl("https://jellyfish-election.vercel.app", { picks, config: { ...DEFAULT_TANK_CONFIG, name: "ゆらゆらふわふわのくらげすいそう1" } }, catalog)!;
    expect(url.length).toBeLessThan(180);
    expect(decodeShare(new URL(url).searchParams.get("t"), catalog)?.picks).toEqual(picks);
    // 20 文字の日本語の名前でも
    const longest = tankShareUrl("https://jellyfish-election.vercel.app", { picks, config: { ...DEFAULT_TANK_CONFIG, name: "水".repeat(MAX_TANK_NAME_LENGTH) } }, catalog)!;
    expect(longest.length).toBeLessThan(200);
  });
});

describe("共有の文面", () => {
  it("名前があれば入れ、なければ入れない", () => {
    expect(tankShareText("ゆらゆら")).toBe("わたしのクラゲ水槽「ゆらゆら」をつくりました! #クラゲ総選挙");
    expect(tankShareText("  ")).toBe("わたしのクラゲ水槽をつくりました! #クラゲ総選挙");
  });
});

describe("冬の設定の共有", () => {
  it("オーロラ・雪・雪だるまが、リンクで行き来できる", () => {
    const state = { picks: { mizukurage: 1 }, config: { ...DEFAULT_TANK_CONFIG, water: "aurora" as const, snowfall: true, snowman: true, showNames: true } };
    const decoded = decodeShare(encodeShare(state, CATALOG), CATALOG)!;
    expect(decoded.config).toEqual(state.config);
  });

  it("冬の設定を足す前に作ったリンクは、同じ見た目のまま読める", () => {
    // 形=横長・水=昼の海・泡=すこし・全部の切り替えがオン(255)
    const old = encodeShare({ picks: { mizukurage: 1 }, config: DEFAULT_TANK_CONFIG }, CATALOG)!.replace(/^2\.\d+\./, "2.041255.");
    const { config } = decodeShare(old, CATALOG)!;
    expect(config).toMatchObject({ water: "day", showNames: true, snowfall: false, snowman: false });
  });
});

describe("飾りを全部オンにした共有", () => {
  it("切り替えが全部オン(番号が4桁)でも、リンクを開ける", () => {
    const config = { ...DEFAULT_TANK_CONFIG, airStone: true, weed: true, coral: true, snow: true, rays: true, sand: true, slow: true, showNames: true, snowfall: true, snowman: true };
    const decoded = decodeShare(encodeShare({ picks: { mizukurage: 1 }, config }, CATALOG), CATALOG);
    expect(decoded?.config).toEqual(config);
  });
});

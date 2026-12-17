import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_TANK_CONFIG } from "./config";
import { EMPTY_TANK_STATE, TANK_GENERATION_KEY, TANK_STORAGE_KEY, loadTank, parseTank, readGeneration, readSnapshot, saveTank, serializeTank } from "./storage";

const SLUGS = ["mizukurage", "akakurage", "kabutokurage"];
const state = { picks: { mizukurage: 2, akakurage: 1 }, config: { ...DEFAULT_TANK_CONFIG, shape: "round" as const, name: "ゆらゆら" } };

beforeEach(() => localStorage.clear());

describe("parseTank", () => {
  it("保存した形をそのまま戻せる", () => {
    expect(parseTank(serializeTank(state, 1), SLUGS)).toEqual({ ...state, hidden: {} });
  });

  it("何も保存されていなければ既定", () => {
    expect(parseTank(null, SLUGS)).toEqual({ ...EMPTY_TANK_STATE, hidden: {} });
  });

  it.each(["", "{", "null", "[]", "123", '"x"', '{"v":2,"picks":{"mizukurage":1}}', '{"picks":{}}'])("壊れた値・古い版(%s)は既定に戻す", (raw) => {
    expect(parseTank(raw, SLUGS)).toEqual({ ...EMPTY_TANK_STATE, hidden: {} });
  });

  it("DB にいない slug だけを捨てる", () => {
    const raw = JSON.stringify({ v: 1, picks: { mizukurage: 2, gone: 3 }, config: {} });
    expect(parseTank(raw, SLUGS).picks).toEqual({ mizukurage: 2 });
  });

  it.each([
    ["同じ種が5匹をこえる", { mizukurage: 6 }],
    ["合計が12匹をこえる", { mizukurage: 5, akakurage: 5, kabutokurage: 3 }],
    ["匹数が整数でない", { mizukurage: 1.5 }],
    ["匹数が文字", { mizukurage: "2" }],
    ["匹数が0以下", { mizukurage: 0 }],
  ])("%s ときは、選んだクラゲを空に戻す(設定は残す)", (_, picks) => {
    const raw = JSON.stringify({ v: 1, picks, config: { shape: "tall" } });
    const r = parseTank(raw, SLUGS);
    expect(r.picks).toEqual({});
    expect(r.config.shape).toBe("tall");
  });

  it("図鑑に出ていない種は hidden に分けて持つ(picks には入れない)", () => {
    const raw = serializeTank({ ...state, picks: { mizukurage: 2, kieta: 3 } }, 1);
    const r = parseTank(raw, SLUGS);
    expect(r.picks).toEqual({ mizukurage: 2 });
    expect(r.hidden).toEqual({ kieta: 3 });
  });

  it("picks が配列・文字列のときも落ちない", () => {
    expect(parseTank('{"v":1,"picks":[1,2],"config":{}}', SLUGS).picks).toEqual({});
    expect(parseTank('{"v":1,"picks":"x","config":{}}', SLUGS).picks).toEqual({});
  });

  it("設定の壊れた項目は既定に戻し、名前は20文字までに切る", () => {
    const raw = JSON.stringify({ v: 1, picks: {}, config: { shape: "square", rays: 3, name: "あ".repeat(60) } });
    const c = parseTank(raw, SLUGS).config;
    expect(c.shape).toBe("wide");
    expect(c.rays).toBe(true);
    expect(c.name).toHaveLength(20);
  });
});

describe("saveTank / loadTank", () => {
  it("保存して読める", () => {
    saveTank(state);
    expect(loadTank(SLUGS)).toEqual({ ...state, hidden: {} });
  });

  it("見えない種(hidden)も、保存し直すときに残す", () => {
    saveTank({ ...state, picks: { mizukurage: 1 } }, { kieta: 3 });
    const raw = JSON.parse(window.localStorage.getItem(TANK_STORAGE_KEY) ?? "{}");
    expect(raw.picks).toEqual({ kieta: 3, mizukurage: 1 });
  });

  it("見えない種を足すと合計が上限を超えるときは、見えている分だけ保存する", () => {
    saveTank({ ...state, picks: { mizukurage: 5, akakurage: 5 } }, { kieta: 3 });
    const raw = JSON.parse(window.localStorage.getItem(TANK_STORAGE_KEY) ?? "{}");
    expect(raw.picks).toEqual({ mizukurage: 5, akakurage: 5 });
  });

  it("0 匹のときは、空の記録を書く(消さない)", () => {
    saveTank(state);
    saveTank({ picks: {}, config: state.config });
    expect(JSON.parse(localStorage.getItem(TANK_STORAGE_KEY) ?? "null")).toMatchObject({ v: 1, gen: 2, picks: {} });
    expect(loadTank(SLUGS).picks).toEqual({});
  });

  it("localStorage が使えなくても落ちない", () => {
    const spy = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    const set = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("denied");
    });
    expect(loadTank(SLUGS)).toEqual({ ...EMPTY_TANK_STATE, hidden: {} });
    expect(() => saveTank(state)).not.toThrow();
    spy.mockRestore();
    set.mockRestore();
  });
});

describe("保存の世代(#112)", () => {
  it("世代のない古い保存も読め、世代は 0 として扱う", () => {
    localStorage.setItem(TANK_STORAGE_KEY, JSON.stringify({ v: 1, picks: { mizukurage: 1 }, config: {} }));
    expect(readGeneration()).toBe(0);
    expect(loadTank(SLUGS).picks).toEqual({ mizukurage: 1 });
  });

  it("保存するたびに世代が 1 ずつ増え、保存後の世代を返す", () => {
    expect(saveTank(state, {}, 0)).toMatchObject({ ok: true, gen: 1 });
    expect(saveTank(state, {}, 1)).toMatchObject({ ok: true, gen: 2 });
    expect(readGeneration()).toBe(2);
  });

  it("読んだあとに別のタブが保存していたら、何も書かずに衝突を返す", () => {
    saveTank(state, {}, 0); // 別のタブ: 世代 1
    const other = { picks: { akakurage: 4 }, config: state.config };
    saveTank(other, {}, 1); // 別のタブ: 世代 2
    const before = localStorage.getItem(TANK_STORAGE_KEY);
    expect(saveTank(state, {}, 1)).toEqual({ ok: false, reason: "conflict" }); // このタブは世代 1 までしか知らない
    expect(localStorage.getItem(TANK_STORAGE_KEY)).toBe(before);
    expect(readGeneration()).toBe(2);
  });

  it("0 匹にして保存しても世代は残るので、あとから届いた古い保存も衝突になり、古い「ぜんぶ外す」は新しい保存を消せない", () => {
    saveTank(state, {}, 0);
    saveTank({ picks: {}, config: state.config }, {}, 1); // 別のタブが「ぜんぶ外す」: 世代 2
    expect(readGeneration()).toBe(2);
    expect(saveTank(state, {}, 1)).toEqual({ ok: false, reason: "conflict" });
    saveTank({ picks: { akakurage: 4 }, config: state.config }, {}, 2); // 別のタブの新しい水槽: 世代 3
    const before = localStorage.getItem(TANK_STORAGE_KEY);
    expect(saveTank({ picks: {}, config: state.config }, {}, 2)).toEqual({ ok: false, reason: "conflict" }); // 古い「ぜんぶ外す」
    expect(localStorage.getItem(TANK_STORAGE_KEY)).toBe(before);
  });

  it("世代を渡さないときは、衝突させない", () => {
    saveTank(state, {}, 0);
    expect(saveTank(state)).toMatchObject({ ok: true, gen: 2 });
  });

  it("水槽と世代は、1つの記録を1回の書き込みで保存する(旧版のタブ向けの世代のキーは、そのあとに書く)", () => {
    const spy = vi.spyOn(Storage.prototype, "setItem");
    try {
      saveTank(state, {}, 0);
      expect(spy.mock.calls.map(([k]) => k)).toEqual([TANK_STORAGE_KEY, TANK_GENERATION_KEY]);
    } finally {
      spy.mockRestore();
    }
    expect(JSON.parse(localStorage.getItem(TANK_STORAGE_KEY) ?? "null")).toMatchObject({ v: 1, gen: 1 });
  });

  it("書けなかったときは、何も変えずに、保存できなかったと返す", () => {
    saveTank(state, {}, 0);
    const before = localStorage.getItem(TANK_STORAGE_KEY);
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    try {
      expect(saveTank({ picks: { akakurage: 4 }, config: state.config }, {}, 1)).toEqual({ ok: false, reason: "unavailable" });
    } finally {
      spy.mockRestore();
    }
    expect(localStorage.getItem(TANK_STORAGE_KEY)).toBe(before);
    expect(readGeneration()).toBe(1);
  });

  it("記録の gen がない・壊れているときは、世代なしとして読み(水槽は捨てない)、別キーの世代を使う", () => {
    localStorage.setItem(TANK_GENERATION_KEY, "4");
    for (const gen of ["", ',"gen":0', ',"gen":"1"', ',"gen":1.5']) {
      const raw = `{"v":1${gen},"picks":{"mizukurage":1},"config":{}}`;
      expect(parseTank(raw, SLUGS).picks).toEqual({ mizukurage: 1 });
      localStorage.setItem(TANK_STORAGE_KEY, raw);
      expect(readGeneration()).toBe(4);
    }
  });

  it("版は 1 のまま: デプロイ前から開いたままの旧版のタブ(v: 1 だけ読み、gen を無視する)も、新しい保存を読める", () => {
    saveTank(state, {}, 0);
    const old = JSON.parse(localStorage.getItem(TANK_STORAGE_KEY) ?? "null");
    expect(old.v).toBe(1);
    expect(old.picks).toEqual(state.picks);
  });

  it("旧版のタブが、世代のない v: 1 で保存し直しても、別キーの世代で続けられる", () => {
    saveTank(state, {}, 0); // 新版: 世代 1
    // 旧版: 別キーの世代を 1 → 2 にして、gen のない記録を書く
    localStorage.setItem(TANK_STORAGE_KEY, JSON.stringify({ v: 1, picks: { akakurage: 3 }, config: {} }));
    localStorage.setItem(TANK_GENERATION_KEY, "2");
    expect(readGeneration()).toBe(2);
    expect(saveTank(state, {}, 1)).toEqual({ ok: false, reason: "conflict" });
    expect(saveTank(state, {}, 2)).toMatchObject({ ok: true, gen: 3 });
  });

  it("移行: 世代を別のキーに持つ古い保存(gen のない記録)を読め、次の保存はその世代の続きになる", () => {
    localStorage.setItem(TANK_STORAGE_KEY, JSON.stringify({ v: 1, picks: { mizukurage: 1 }, config: {} }));
    localStorage.setItem(TANK_GENERATION_KEY, "5");
    expect(readGeneration()).toBe(5);
    expect(saveTank(state, {}, 5)).toMatchObject({ ok: true, gen: 6 });
    expect(readGeneration()).toBe(6);
  });

  it("旧版のタブ向けに、世代を別のキーにも書く。旧版は、そのキーだけで衝突に気づける", () => {
    saveTank(state, {}, 0);
    saveTank(state, {}, 1);
    expect(localStorage.getItem(TANK_GENERATION_KEY)).toBe("2");
  });

  it("別のキーの世代が書けなくても、保存は成功する(世代の正は記録の中)", () => {
    const real = Storage.prototype.setItem;
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key: string, value: string) {
      if (key === TANK_GENERATION_KEY) throw new Error("quota");
      return real.call(this, key, value);
    });
    try {
      expect(saveTank(state, {}, 0)).toMatchObject({ ok: true, gen: 1 });
    } finally {
      spy.mockRestore();
    }
    expect(readGeneration()).toBe(1);
  });

  it("移行: 別キーの世代が壊れていれば 0 として扱う", () => {
    localStorage.setItem(TANK_STORAGE_KEY, JSON.stringify({ v: 1, picks: {}, config: {} }));
    for (const v of ["あいう", "-3"]) {
      localStorage.setItem(TANK_GENERATION_KEY, v);
      expect(readGeneration()).toBe(0);
    }
  });

  it("世代は、記録の世代と別キーの世代の大きいほう(旧版のタブの保存で、別キーだけが進んでも、新しい世代になる)", () => {
    saveTank(state, {}, 0); // 記録 1・別キー 1
    localStorage.setItem(TANK_GENERATION_KEY, "2"); // 旧版のタブが保存(記録の世代は 1 のまま)
    expect(readGeneration()).toBe(2);
    localStorage.setItem(TANK_GENERATION_KEY, "0"); // 別キーが書けなかったあと(記録のほうが大きい)
    expect(readGeneration()).toBe(1);
  });

  it("0 匹のときは、設定も既定に戻して保存する(最後の1匹を個別に外したときも、名前を残さない)", () => {
    saveTank(state, {}, 0);
    saveTank({ picks: {}, config: state.config }, {}, 1);
    expect(loadTank(SLUGS).config).toEqual(DEFAULT_TANK_CONFIG);
  });

  it("readSnapshot は、世代と水槽の文字列と、読み込んだ水槽をそろえて返す", () => {
    saveTank(state, {}, 0);
    const snap = readSnapshot(SLUGS);
    expect(snap.gen).toBe(1);
    expect(snap.raw).toBe(localStorage.getItem(TANK_STORAGE_KEY));
    expect(snap.tank).toEqual({ ...state, hidden: {} });
  });

  it("移行中の v: 1 は、別キーの世代を先に読む(読む間に旧版のタブが保存しても、古い世代が残り、衝突に気づける)", () => {
    localStorage.setItem(TANK_STORAGE_KEY, JSON.stringify({ v: 1, picks: { mizukurage: 1 }, config: {} }));
    localStorage.setItem(TANK_GENERATION_KEY, "3");
    const getItem = Storage.prototype.getItem;
    let fired = false;
    const spy = vi.spyOn(Storage.prototype, "getItem").mockImplementation(function (this: Storage, key: string) {
      const value = getItem.call(this, key);
      if (!fired && (key === TANK_GENERATION_KEY || key === TANK_STORAGE_KEY)) {
        // 1つ目の読み取りの直後に、旧版のタブが保存を終える
        fired = true;
        localStorage.setItem(TANK_STORAGE_KEY, JSON.stringify({ v: 1, picks: { akakurage: 2 }, config: {} }));
        localStorage.setItem(TANK_GENERATION_KEY, "4");
      }
      return value;
    });
    try {
      expect(readSnapshot(SLUGS).gen).toBe(3);
    } finally {
      spy.mockRestore();
    }
    expect(saveTank(state, {}, 3)).toEqual({ ok: false, reason: "conflict" });
  });
});

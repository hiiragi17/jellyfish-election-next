import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_TANK_CONFIG } from "./config";
import { EMPTY_TANK_STATE, TANK_GENERATION_KEY, TANK_STORAGE_KEY, loadTank, parseTank, readGeneration, readSnapshot, saveTank, serializeTank } from "./storage";

const SLUGS = ["mizukurage", "akakurage", "kabutokurage"];
const state = { picks: { mizukurage: 2, akakurage: 1 }, config: { ...DEFAULT_TANK_CONFIG, shape: "round" as const, name: "ゆらゆら" } };

beforeEach(() => localStorage.clear());

describe("parseTank", () => {
  it("保存した形をそのまま戻せる", () => {
    expect(parseTank(serializeTank(state), SLUGS)).toEqual({ ...state, hidden: {} });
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
    const raw = serializeTank({ ...state, picks: { mizukurage: 2, kieta: 3 } });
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

  it("0 匹のときは保存を消す", () => {
    saveTank(state);
    saveTank({ picks: {}, config: state.config });
    expect(localStorage.getItem(TANK_STORAGE_KEY)).toBeNull();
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

  it("保存が消えて(0 匹)も世代は残るので、消えたあとに届いた古い保存も衝突になる", () => {
    saveTank(state, {}, 0);
    saveTank({ picks: {}, config: state.config }, {}, 1); // 別のタブが「ぜんぶ外す」
    expect(localStorage.getItem(TANK_STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem(TANK_GENERATION_KEY)).toBe("2");
    expect(saveTank(state, {}, 1)).toEqual({ ok: false, reason: "conflict" });
    expect(localStorage.getItem(TANK_STORAGE_KEY)).toBeNull();
  });

  it("世代を渡さないときは、衝突させない", () => {
    saveTank(state, {}, 0);
    expect(saveTank(state)).toMatchObject({ ok: true, gen: 2 });
  });

  it("壊れた世代は 0 として扱う", () => {
    localStorage.setItem(TANK_GENERATION_KEY, "あいう");
    expect(readGeneration()).toBe(0);
    localStorage.setItem(TANK_GENERATION_KEY, "-3");
    expect(readGeneration()).toBe(0);
  });

  it("世代が書けなかったときは、書けた水槽を元に戻して、保存できなかったと返す(途中まで保存した状態を残さない)", () => {
    saveTank(state, {}, 0);
    const before = localStorage.getItem(TANK_STORAGE_KEY);
    const real = Storage.prototype.setItem;
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key: string, value: string) {
      if (key === TANK_GENERATION_KEY) throw new Error("quota");
      return real.call(this, key, value);
    });
    try {
      expect(saveTank({ picks: { akakurage: 4 }, config: state.config }, {}, 1)).toEqual({ ok: false, reason: "unavailable" });
    } finally {
      spy.mockRestore();
    }
    expect(localStorage.getItem(TANK_STORAGE_KEY)).toBe(before);
    expect(readGeneration()).toBe(1);
  });

  it("水槽そのものが書けなかったときは、元に戻す書き込みをしない(別タブが書いた水槽を、古い値で上書きしない)", () => {
    saveTank(state, {}, 0);
    const real = Storage.prototype.setItem;
    const remote = JSON.stringify({ v: 1, picks: { mizukurage: 3 }, config: {} });
    let failed = false;
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key: string, value: string) {
      if (key === TANK_STORAGE_KEY && !failed) {
        // 書こうとする間に、別タブが保存を終え、こちらの書き込みは失敗する(1回だけ)
        failed = true;
        real.call(this, TANK_STORAGE_KEY, remote);
        throw new Error("quota");
      }
      return real.call(this, key, value);
    });
    try {
      expect(saveTank({ picks: { akakurage: 4 }, config: state.config }, {}, 1)).toEqual({ ok: false, reason: "unavailable" });
    } finally {
      spy.mockRestore();
    }
    expect(localStorage.getItem(TANK_STORAGE_KEY)).toBe(remote);
  });

  it("保存が何もなかったところに、世代だけ書けずに失敗しても、水槽は残らない", () => {
    const real = Storage.prototype.setItem;
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key: string, value: string) {
      if (key === TANK_GENERATION_KEY) throw new Error("quota");
      return real.call(this, key, value);
    });
    try {
      expect(saveTank(state, {}, 0)).toEqual({ ok: false, reason: "unavailable" });
    } finally {
      spy.mockRestore();
    }
    expect(localStorage.getItem(TANK_STORAGE_KEY)).toBeNull();
  });

  it("readSnapshot は、世代と水槽の文字列と、読み込んだ水槽をそろえて返す", () => {
    saveTank(state, {}, 0);
    const snap = readSnapshot(SLUGS);
    expect(snap.gen).toBe(1);
    expect(snap.raw).toBe(localStorage.getItem(TANK_STORAGE_KEY));
    expect(snap.tank).toEqual({ ...state, hidden: {} });
  });
});

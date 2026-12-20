import { describe, expect, it } from "vitest";
import { addVotedToday, jstDay, loadVotedToday } from "./voted-today";

function memoryStore(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: (k: string) => (k in data ? data[k] : null),
    setItem: (k: string, v: string) => {
      data[k] = v;
    },
  };
}

// 2026-12-19 12:00 JST(= 03:00 UTC)
const NOON = Date.UTC(2026, 11, 19, 3, 0, 0);
const NEXT_DAY = NOON + 24 * 60 * 60 * 1000;

describe("jstDay", () => {
  it("UTC では前日でも、JST の日付で返す", () => {
    expect(jstDay(Date.UTC(2026, 11, 18, 15, 0, 0))).toBe("2026-12-19"); // 00:00 JST
    expect(jstDay(Date.UTC(2026, 11, 18, 14, 59, 59))).toBe("2026-12-18"); // 23:59:59 JST
  });
});

describe("きょう入れたクラゲの記録", () => {
  it("何も無ければ空", () => {
    expect(loadVotedToday(memoryStore(), NOON)).toEqual({});
  });

  it("足した票が、読み直しても残る(同じクラゲは数が増える)", () => {
    const store = memoryStore();
    expect(addVotedToday(store, NOON, 3)).toEqual({ 3: 1 });
    expect(addVotedToday(store, NOON, 3)).toEqual({ 3: 2 });
    expect(addVotedToday(store, NOON, 7)).toEqual({ 3: 2, 7: 1 });
    expect(loadVotedToday(store, NOON)).toEqual({ 3: 2, 7: 1 });
  });

  it("日付(JST 0:00)が変わると、前日の分は出ない。足すと、新しい日だけになる", () => {
    const store = memoryStore();
    addVotedToday(store, NOON, 3);
    expect(loadVotedToday(store, NEXT_DAY)).toEqual({});
    expect(addVotedToday(store, NEXT_DAY, 5)).toEqual({ 5: 1 });
    expect(loadVotedToday(store, NEXT_DAY)).toEqual({ 5: 1 });
  });

  it("壊れた値・形の違う値は、空として扱う", () => {
    for (const raw of ["not json", "null", "[]", '{"day":"2026-12-19"}', '{"day":"2026-12-19","counts":{"1":"x"}}', '{"day":"2026-12-19","counts":{"1":0}}']) {
      expect(loadVotedToday(memoryStore({ "jf-voted-today": raw }), NOON), raw).toEqual({});
    }
  });

  it("保存先が無い・読み書きで例外になっても、投票は妨げない", () => {
    expect(loadVotedToday(null, NOON)).toEqual({});
    expect(addVotedToday(null, NOON, 3)).toEqual({ 3: 1 });
    const broken = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("quota");
      },
    };
    expect(loadVotedToday(broken, NOON)).toEqual({});
    expect(addVotedToday(broken, NOON, 3)).toEqual({ 3: 1 });
  });
});

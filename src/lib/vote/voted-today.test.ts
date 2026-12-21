import { describe, expect, it } from "vitest";
import { addVotedToday, jstDay, loadVotedToday, purgeStaleVotes } from "./voted-today";

function memoryStore(initial: Record<string, string> = {}) {
  const data: Record<string, string> = { ...initial };
  return {
    data,
    get length() {
      return Object.keys(data).length;
    },
    key: (i: number) => Object.keys(data)[i] ?? null,
    getItem: (k: string) => (k in data ? data[k] : null),
    setItem: (k: string, v: string) => {
      data[k] = v;
    },
    removeItem: (k: string) => {
      delete data[k];
    },
  };
}

// 2026-12-19 12:00 JST(= 03:00 UTC)
const NOON = Date.UTC(2026, 11, 19, 3, 0, 0);
const TODAY = jstDay(NOON);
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
    addVotedToday(store, TODAY, 3);
    addVotedToday(store, TODAY, 3);
    addVotedToday(store, TODAY, 7);
    expect(loadVotedToday(store, NOON)).toEqual({ 3: 2, 7: 1 });
  });

  it("1票ごとに別のキーに書く。既存の値は読まず、書き換えない(別タブの記録を上書きしない)", () => {
    const store = memoryStore();
    addVotedToday(store, TODAY, 1);
    const before = { ...store.data };
    addVotedToday(store, TODAY, 2);
    // 先にあったキーは、そのまま
    for (const [k, v] of Object.entries(before)) expect(store.data[k]).toBe(v);
    expect(Object.keys(store.data)).toHaveLength(2);

    // 別のタブが、同じ時点の空の状態から書いた2票が、どちらも残る(読み取り→書き込みの競合がない)
    const shared = memoryStore();
    const tabA = { ...shared, setItem: shared.setItem };
    const tabB = { ...shared, setItem: shared.setItem };
    addVotedToday(tabA as never, TODAY, 1);
    addVotedToday(tabB as never, TODAY, 2);
    expect(loadVotedToday(shared, NOON)).toEqual({ 1: 1, 2: 1 });
  });

  it("日付(JST 0:00)が変わると、前の日の分は、きょうの分に数えない", () => {
    const store = memoryStore();
    addVotedToday(store, TODAY, 3);
    expect(loadVotedToday(store, NEXT_DAY)).toEqual({});
    addVotedToday(store, jstDay(NEXT_DAY), 5);
    expect(loadVotedToday(store, NEXT_DAY)).toEqual({ 5: 1 });
  });

  it("送った日の票として数える(応答が日付をまたいで届いても、前の日の票は、翌日の分に入らない)", () => {
    const store = memoryStore();
    addVotedToday(store, TODAY, 3); // 送ったのは TODAY。保存する時点では、もう翌日
    expect(loadVotedToday(store, NEXT_DAY)).toEqual({});
  });

  it("前の日・形の違うキーは消す。関係ないキーには触らない", () => {
    const store = memoryStore({ "other-app": "keep", "jf-voted:broken": "1", "jf-voted:2000-01-01:1:abc": "1" });
    addVotedToday(store, TODAY, 3);
    purgeStaleVotes(store, NOON);
    expect(Object.keys(store.data).sort()).toEqual(["other-app", expect.stringMatching(/^jf-voted:2026-12-19:3:/)].sort());
    expect(store.data["other-app"]).toBe("keep");
  });

  it("消すのは「きょうより前」だけ。0:00 の直前に取った「きょう」で、別のタブが書いた新しい日のキーを消さない", () => {
    const tomorrow = jstDay(NEXT_DAY);
    const store = memoryStore({ [`jf-voted:${tomorrow}:3:from-another-tab`]: "1", [`jf-voted:${TODAY}:3:today`]: "1" });
    purgeStaleVotes(store, NOON); // 古い「きょう」(TODAY)で消す
    expect(Object.keys(store.data).sort()).toEqual([`jf-voted:${TODAY}:3:today`, `jf-voted:${tomorrow}:3:from-another-tab`].sort());
  });

  it("保存先が無い・読み書きで例外になっても、投票は妨げない", () => {
    expect(loadVotedToday(null, NOON)).toEqual({});
    expect(() => addVotedToday(null, TODAY, 3)).not.toThrow();
    expect(() => purgeStaleVotes(null, NOON)).not.toThrow();
    const broken = {
      length: 1,
      key: () => {
        throw new Error("blocked");
      },
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("quota");
      },
      removeItem: () => {
        throw new Error("blocked");
      },
    };
    expect(loadVotedToday(broken, NOON)).toEqual({});
    expect(() => addVotedToday(broken, TODAY, 3)).not.toThrow();
    expect(() => purgeStaleVotes(broken, NOON)).not.toThrow();
  });
});

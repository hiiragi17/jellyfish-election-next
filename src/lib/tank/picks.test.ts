import { describe, expect, it } from "vitest";
import { MAX_EACH, MAX_TOTAL } from "./config";
import { addPick, canAdd, removePick, totalPicks, type Picks } from "./picks";

describe("選んだクラゲの操作", () => {
  it("ふやすと 1 匹ずつ入る", () => {
    let p: Picks = {};
    p = addPick(p, "mizukurage");
    p = addPick(p, "mizukurage");
    p = addPick(p, "akakurage");
    expect(p).toEqual({ mizukurage: 2, akakurage: 1 });
    expect(totalPicks(p)).toBe(3);
  });

  it(`同じ種は ${MAX_EACH} 匹まで`, () => {
    let p: Picks = {};
    for (let i = 0; i < MAX_EACH + 3; i++) p = addPick(p, "mizukurage");
    expect(p.mizukurage).toBe(MAX_EACH);
    expect(canAdd(p, "mizukurage")).toBe(false);
    expect(canAdd(p, "akakurage")).toBe(true);
  });

  it(`合計は ${MAX_TOTAL} 匹まで`, () => {
    let p: Picks = {};
    const slugs = ["a", "b", "c", "d", "e"];
    for (let r = 0; r < MAX_EACH; r++) for (const s of slugs) p = addPick(p, s);
    expect(totalPicks(p)).toBe(MAX_TOTAL);
    expect(canAdd(p, "z")).toBe(false);
    expect(addPick(p, "z")).toBe(p);
  });

  it("へらして 0 匹になった種は消える。いない種は何も起きない", () => {
    const p: Picks = { a: 2, b: 1 };
    expect(removePick(p, "a")).toEqual({ a: 1, b: 1 });
    expect(removePick(p, "b")).toEqual({ a: 2 });
    expect(removePick(p, "nothing")).toBe(p);
  });

  it("元のオブジェクトを書きかえない", () => {
    const p: Picks = { a: 1 };
    addPick(p, "a");
    removePick(p, "a");
    expect(p).toEqual({ a: 1 });
  });
});

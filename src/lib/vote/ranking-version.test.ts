import { describe, expect, it } from "vitest";
import { rankingVersion } from "./ranking-version";

const items = [
  { id: 1, name: "a", votes: 6 },
  { id: 2, name: "b", votes: 4 },
];

describe("rankingVersion", () => {
  it("同じ中身なら同じ値", () => {
    expect(rankingVersion({ open: true, items })).toBe(rankingVersion({ open: true, items: [...items] }));
  });

  it("受付が終わると、票が同じでも変わる", () => {
    expect(rankingVersion({ open: false, items })).not.toBe(rankingVersion({ open: true, items }));
  });

  it("クラゲの削除で票が減り、総票数が元に戻っても、前と同じ値にならない", () => {
    const after = [{ id: 1, name: "a", votes: 10 }];
    expect(rankingVersion({ open: true, items: after })).not.toBe(rankingVersion({ open: true, items }));
  });

  it("名前が変わると変わる", () => {
    expect(rankingVersion({ open: true, items: [{ ...items[0], name: "c" }, items[1]] })).not.toBe(rankingVersion({ open: true, items }));
  });
});

import { describe, expect, it } from "vitest";
import { groupLabel } from "./filters";

describe("groupLabel", () => {
  it("知っている分類は、なかまの呼び名を返す", () => {
    expect(groupLabel("鉢虫綱")).toBe("鉢クラゲ");
    expect(groupLabel(" 箱虫綱 ")).toBe("箱クラゲ");
  });

  it("分類が分からない・空なら、空文字を返す", () => {
    expect(groupLabel(null)).toBe("");
    expect(groupLabel("")).toBe("");
    expect(groupLabel("知らない綱")).toBe("");
  });

  it("管理画面の自由入力が __proto__ や constructor でも、継承されたものを返さない", () => {
    expect(groupLabel("__proto__")).toBe("");
    expect(groupLabel("constructor")).toBe("");
    expect(groupLabel("toString")).toBe("");
  });
});

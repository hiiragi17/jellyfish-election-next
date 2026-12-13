import { describe, expect, it } from "vitest";
import { isAdminPath, isThemeMode, nextMode, resolveTheme, themeFromHour } from "./resolve";

describe("themeFromHour", () => {
  it.each([
    [0, "night"],
    [5, "night"],
    [6, "day"],
    [15, "day"],
    [16, "dusk"],
    [18, "dusk"],
    [19, "night"],
    [23, "night"],
  ])("%i 時は %s", (hour, expected) => {
    expect(themeFromHour(hour)).toBe(expected);
  });
});

describe("resolveTheme", () => {
  it("自動のときは時刻で決める", () => {
    expect(resolveTheme("auto", new Date(2026, 0, 1, 17, 30))).toBe("dusk");
  });
  it("手動のときは時刻に関係なくそのテーマ", () => {
    expect(resolveTheme("night", new Date(2026, 0, 1, 12, 0))).toBe("night");
  });
});

describe("nextMode", () => {
  it("自動 → 昼 → 夕方 → 夜 → 自動", () => {
    expect(nextMode("auto")).toBe("day");
    expect(nextMode("day")).toBe("dusk");
    expect(nextMode("dusk")).toBe("night");
    expect(nextMode("night")).toBe("auto");
  });
});

describe("isThemeMode", () => {
  it("正しい値だけ通す", () => {
    expect(isThemeMode("dusk")).toBe(true);
    expect(isThemeMode("morning")).toBe(false);
    expect(isThemeMode(null)).toBe(false);
  });
});

describe("isAdminPath", () => {
  it.each([
    ["/admin", true],
    ["/admin/", true],
    ["/admin/elections", true],
    ["/admin/login", true],
    ["/", false],
    ["/vote/mizukurage", false],
    ["/administrator", false],
    [null, false],
  ])("%s は %s", (path, expected) => {
    expect(isAdminPath(path)).toBe(expected);
  });
});

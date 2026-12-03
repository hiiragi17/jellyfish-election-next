import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { THEME_INIT_SCRIPT } from "./init-script";
import { THEME_STORAGE_KEY, themeFromHour } from "./resolve";

function runScript() {
  new Function(THEME_INIT_SCRIPT)();
  return document.documentElement.getAttribute("data-theme");
}

describe("THEME_INIT_SCRIPT", () => {
  beforeEach(() => {
    document.documentElement.removeAttribute("data-theme");
    localStorage.clear();
  });
  afterEach(() => vi.useRealTimers());

  it("保存がなければ時刻から決め、resolve.ts と全時刻で一致する", () => {
    for (let hour = 0; hour < 24; hour++) {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 0, 1, hour, 0));
      expect(runScript()).toBe(themeFromHour(hour));
      vi.useRealTimers();
    }
  });

  it("手動で選んだテーマが保存されていればそれを使う", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "night");
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 1, 12, 0));
    expect(runScript()).toBe("night");
  });

  it("保存が「auto」や不正な値なら時刻で決める", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 1, 17, 0));
    localStorage.setItem(THEME_STORAGE_KEY, "auto");
    expect(runScript()).toBe("dusk");
    localStorage.setItem(THEME_STORAGE_KEY, "bogus");
    expect(runScript()).toBe("dusk");
  });
});

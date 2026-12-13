import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { THEME_INIT_SCRIPT } from "./init-script";
import { THEME_STORAGE_KEY, isAdminPath, themeFromHour } from "./resolve";

function runScript() {
  new Function(THEME_INIT_SCRIPT)();
  return document.documentElement.getAttribute("data-theme");
}

describe("THEME_INIT_SCRIPT", () => {
  beforeEach(() => {
    document.documentElement.removeAttribute("data-theme");
    localStorage.clear();
    window.history.replaceState(null, "", "/admin");
  });
  afterEach(() => {
    vi.useRealTimers();
    window.history.replaceState(null, "", "/");
  });

  it("保存がなければ時刻から決め、resolve.ts と全時刻で一致する", () => {
    for (let hour = 0; hour < 24; hour++) {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 0, 1, hour, 0));
      expect(runScript()).toBe(themeFromHour(hour));
      vi.useRealTimers();
    }
  });

  it("管理画面では、手動で選んだテーマが保存されていればそれを使う", () => {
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

  it("公開側では、保存されたテーマがあっても時刻で決める", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "night");
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 1, 12, 0));
    for (const path of ["/", "/vote/mizukurage", "/administrator"]) {
      window.history.replaceState(null, "", path);
      expect(runScript()).toBe("day");
    }
  });

  it("管理画面かどうかの判定が resolve.ts の isAdminPath と一致する", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "night");
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 1, 12, 0));
    for (const path of ["/admin", "/admin/", "/admin/login", "/", "/admin-x", "/administrator", "/vote"]) {
      window.history.replaceState(null, "", path);
      expect(runScript() === "night").toBe(isAdminPath(path));
    }
  });
});

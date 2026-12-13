import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "./ThemeProvider";
import { ThemeToggle } from "./ThemeToggle";
import { THEME_STORAGE_KEY } from "@/lib/theme/resolve";

// ボタンは管理画面にだけ置く(#73)。既定は管理画面のパスで試す
const pathname = vi.hoisted(() => ({ value: "/admin" }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname.value }));

function setup() {
  render(
    <ThemeProvider>
      <ThemeToggle />
    </ThemeProvider>,
  );
  return screen.getByRole("button");
}

describe("ThemeToggle", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
    pathname.value = "/admin";
  });

  it("押すたびに 自動 → 昼 → 夕方 → 夜 → 自動 と切り替わり、<html data-theme> に反映される", () => {
    const button = setup();
    expect(button).toHaveAccessibleName(/自動/);

    fireEvent.click(button);
    expect(document.documentElement).toHaveAttribute("data-theme", "day");
    expect(button).toHaveAccessibleName(/昼/);

    fireEvent.click(button);
    expect(document.documentElement).toHaveAttribute("data-theme", "dusk");

    fireEvent.click(button);
    expect(document.documentElement).toHaveAttribute("data-theme", "night");

    fireEvent.click(button);
    expect(button).toHaveAccessibleName(/自動/);
  });

  it("選んだモードを保存する", () => {
    const button = setup();
    fireEvent.click(button);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("day");
  });

  it("保存されたモードで始まる", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "dusk");
    setup();
    expect(document.documentElement).toHaveAttribute("data-theme", "dusk");
  });

  describe("公開側(#73)", () => {
    afterEach(() => vi.useRealTimers());

    it("保存されたテーマがあっても時刻で決める", () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 0, 1, 12, 0));
      localStorage.setItem(THEME_STORAGE_KEY, "night");
      pathname.value = "/vote/mizukurage";
      render(<ThemeProvider>{null}</ThemeProvider>);
      expect(document.documentElement).toHaveAttribute("data-theme", "day");
    });

    it("公開側では localStorage を読まない", () => {
      const getItem = vi.spyOn(Storage.prototype, "getItem");
      pathname.value = "/vote/mizukurage";
      render(<ThemeProvider>{null}</ThemeProvider>);
      expect(getItem).not.toHaveBeenCalled();
      getItem.mockRestore();
    });

    it("公開側から管理画面へ移ると、保存した選択がちらつかずに効く", () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 0, 1, 12, 0));
      localStorage.setItem(THEME_STORAGE_KEY, "night");
      pathname.value = "/";
      const { rerender } = render(<ThemeProvider>{null}</ThemeProvider>);
      expect(document.documentElement).toHaveAttribute("data-theme", "day");
      const original = document.documentElement.setAttribute.bind(document.documentElement);
      const seen: string[] = [];
      const spy = vi.spyOn(document.documentElement, "setAttribute").mockImplementation((name, value) => {
        if (name === "data-theme") seen.push(value);
        original(name, value);
      });
      pathname.value = "/admin";
      rerender(<ThemeProvider>{null}</ThemeProvider>);
      expect(document.documentElement).toHaveAttribute("data-theme", "night");
      expect(seen).toEqual(["night"]);
      spy.mockRestore();
    });

    it("管理画面から公開側へ移ると、選んだテーマから時刻のテーマに戻る", () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 0, 1, 12, 0));
      localStorage.setItem(THEME_STORAGE_KEY, "night");
      const { rerender } = render(<ThemeProvider>{null}</ThemeProvider>);
      expect(document.documentElement).toHaveAttribute("data-theme", "night");
      pathname.value = "/";
      rerender(<ThemeProvider>{null}</ThemeProvider>);
      expect(document.documentElement).toHaveAttribute("data-theme", "day");
    });
  });

  describe("初回表示のちらつき防止", () => {
    afterEach(() => vi.useRealTimers());

    it("昼に「夜」を保存していても、data-theme が一度も昼にならない", () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 0, 1, 12, 0));
      localStorage.setItem(THEME_STORAGE_KEY, "night");
      // init-script が描画前に付けた状態を再現する
      document.documentElement.setAttribute("data-theme", "night");
      // data-theme への書き込みを全部記録する(MutationObserver は同じ描画内の書き換えをまとめてしまうため、setAttribute を直接見る)
      const original = document.documentElement.setAttribute.bind(document.documentElement);
      const seen: string[] = [];
      vi.spyOn(document.documentElement, "setAttribute").mockImplementation((name, value) => {
        if (name === "data-theme") seen.push(value);
        original(name, value);
      });

      setup();

      expect(seen).not.toContain("day");
      expect(document.documentElement).toHaveAttribute("data-theme", "night");
    });
  });
});

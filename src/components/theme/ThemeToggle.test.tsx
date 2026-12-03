import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { ThemeProvider } from "./ThemeProvider";
import { ThemeToggle } from "./ThemeToggle";
import { THEME_STORAGE_KEY } from "@/lib/theme/resolve";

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
});

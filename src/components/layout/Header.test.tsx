import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Header } from "./Header";
import { isActive } from "./nav";

const pathname = vi.hoisted(() => ({ value: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname.value }));

describe("isActive", () => {
  it("同じパスと配下のパスだけを現在地とする", () => {
    expect(isActive("/jellyfish", "/jellyfish")).toBe(true);
    expect(isActive("/jellyfish/mizukurage", "/jellyfish")).toBe(true);
    expect(isActive("/jellyfish-x", "/jellyfish")).toBe(false);
    expect(isActive("/", "/vote")).toBe(false);
  });
});

describe("Header", () => {
  it("5つのナビとロゴを表示する", () => {
    pathname.value = "/";
    render(<Header />);
    expect(screen.getByRole("link", { name: "クラゲ総選挙" })).toHaveAttribute("href", "/");
    expect(screen.getAllByRole("link")).toHaveLength(6);
    expect(screen.getByRole("link", { name: "おみくじ" })).toHaveAttribute("href", "/omikuji");
    expect(screen.queryByRole("link", { current: "page" })).toBeNull();
  });

  it("現在のページに aria-current が付く", () => {
    pathname.value = "/ranking";
    render(<Header />);
    expect(screen.getByRole("link", { name: "開票結果" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "投票する" })).not.toHaveAttribute("aria-current");
  });

  describe("スマホのメニュー(#117)", () => {
    const toggle = () => screen.getByRole("button", { name: /^メニューを(開く|閉じる)$/ });

    it("最初は閉じていて、ボタンで開閉できる(aria-expanded とメニューの紐づけ)", () => {
      render(<Header />);
      expect(toggle()).toHaveAttribute("aria-expanded", "false");
      expect(toggle()).toHaveAttribute("aria-controls", "site-menu");
      expect(document.getElementById("site-menu")).not.toHaveClass("is-open");
      fireEvent.click(toggle());
      expect(toggle()).toHaveAttribute("aria-expanded", "true");
      expect(document.getElementById("site-menu")).toHaveClass("is-open");
      fireEvent.click(toggle());
      expect(toggle()).toHaveAttribute("aria-expanded", "false");
    });

    it("ラベルが開閉で変わり、外側(暗くした部分)を押すと閉じる", () => {
      render(<Header />);
      expect(toggle()).toHaveAccessibleName("メニューを開く");
      fireEvent.click(toggle());
      expect(toggle()).toHaveAccessibleName("メニューを閉じる");
      fireEvent.click(document.querySelector(".site-menu-shade")!);
      expect(toggle()).toHaveAttribute("aria-expanded", "false");
      expect(document.querySelector(".site-menu-shade")).toBeNull();
    });

    it("Esc で閉じ、ボタンに戻る", () => {
      render(<Header />);
      fireEvent.click(toggle());
      fireEvent.keyDown(screen.getByRole("link", { name: "投票する" }), { key: "Escape" });
      expect(toggle()).toHaveAttribute("aria-expanded", "false");
      expect(toggle()).toHaveFocus();
    });

    it("ロゴを押しても閉じる", () => {
      render(<Header />);
      fireEvent.click(toggle());
      fireEvent.click(screen.getByRole("link", { name: "クラゲ総選挙" }));
      expect(toggle()).toHaveAttribute("aria-expanded", "false");
    });

    it("リンクを押すと閉じる", () => {
      render(<Header />);
      fireEvent.click(toggle());
      fireEvent.click(screen.getByRole("link", { name: "開票結果" }));
      expect(toggle()).toHaveAttribute("aria-expanded", "false");
    });
  });
});

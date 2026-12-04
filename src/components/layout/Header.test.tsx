import { render, screen } from "@testing-library/react";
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
  it("3つのナビとロゴを表示する", () => {
    pathname.value = "/";
    render(<Header />);
    expect(screen.getByRole("link", { name: "クラゲ総選挙" })).toHaveAttribute("href", "/");
    expect(screen.getAllByRole("link")).toHaveLength(4);
    expect(screen.queryByRole("link", { current: "page" })).toBeNull();
  });

  it("現在のページに aria-current が付く", () => {
    pathname.value = "/results";
    render(<Header />);
    expect(screen.getByRole("link", { name: "開票結果" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "投票する" })).not.toHaveAttribute("aria-current");
  });
});

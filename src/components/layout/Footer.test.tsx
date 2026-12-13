import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Footer } from "./Footer";

describe("Footer", () => {
  it("参考サイト・写真のクレジット・利用規約・プライバシーポリシーへのリンクを出す", () => {
    render(<Footer />);
    const nav = screen.getByRole("navigation", { name: "フッター" });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "参考サイト" })).toHaveAttribute("href", "/references");
    expect(screen.getByRole("link", { name: "写真のクレジット" })).toHaveAttribute("href", "/credits");
    expect(screen.getByRole("link", { name: "利用規約" })).toHaveAttribute("href", "/terms");
    expect(screen.getByRole("link", { name: "プライバシーポリシー" })).toHaveAttribute("href", "/privacy");
  });
});

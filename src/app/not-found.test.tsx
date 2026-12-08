import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ErrorPage from "./error";
import NotFound from "./not-found";

describe("404 / 500", () => {
  it("404 はトップと投票へのリンクを出す", () => {
    render(<NotFound />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("ページが見つかりません");
    expect(screen.getByRole("link", { name: "トップへ戻る" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "投票する" })).toHaveAttribute("href", "/vote");
  });

  it("500 は「もう一度試す」で retry(取り直し)を呼ぶ", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const retry = vi.fn();
    render(<ErrorPage error={new Error("x")} retry={retry} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("うまく表示できませんでした");
    fireEvent.click(screen.getByRole("button", { name: "もう一度試す" }));
    expect(retry).toHaveBeenCalledOnce();
  });
});

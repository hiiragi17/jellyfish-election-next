import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Home from "./page";

describe("トップページ", () => {
  it("見出しとCTAと3つの区画が出る", () => {
    render(<Home />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("クラゲ総選挙");
    expect(screen.getByRole("link", { name: "推しに投票する" })).toHaveAttribute("href", "/vote");
    expect(screen.getByRole("link", { name: "いまの順位を見る" })).toHaveAttribute("href", "/results");
    for (const name of ["いまの暫定ランキング", "今日のクラゲ", "投票のしかた"]) {
      expect(screen.getByRole("heading", { level: 2, name })).toBeInTheDocument();
    }
  });

  it("暫定ランキングは読み上げ順が1→2→3で、サンプルだと明記される", () => {
    render(<Home />);
    const labels = screen.getAllByRole("listitem").map((li) => li.querySelector(".rank-label")?.textContent).filter(Boolean);
    expect(labels).toEqual(["第1位 センター", "第2位", "第3位"]);
    expect(screen.getByText("※ 数字はサンプルです")).toBeInTheDocument();
    expect(screen.getByText("第1位 センター")).toBeInTheDocument();
    expect(screen.getByText("1,502 票")).toBeInTheDocument();
  });
});

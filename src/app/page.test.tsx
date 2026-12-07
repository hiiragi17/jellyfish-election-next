import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Hero } from "@/components/home/Hero";
import Home from "./page";

// DB には繋がない(回の状態は unavailable になり、ヒーローは「1日3票まで」だけ出す)
vi.mock("@/lib/db", () => ({
  getDb: () => {
    throw new Error("テストでは DB に繋がない");
  },
}));
vi.spyOn(console, "error").mockImplementation(() => {});

describe("トップページ", () => {
  it("見出しとCTAと3つの区画が出る", async () => {
    render(await Home());
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("クラゲ総選挙");
    expect(screen.getByRole("link", { name: "推しに投票する" })).toHaveAttribute("href", "/vote");
    expect(screen.getByRole("link", { name: "いまの順位を見る" })).toHaveAttribute("href", "/ranking");
    for (const name of ["いまの暫定ランキング", "今日のクラゲ", "投票のしかた"]) {
      expect(screen.getByRole("heading", { level: 2, name })).toBeInTheDocument();
    }
  });

  it("暫定ランキングは読み上げ順が1→2→3で、サンプルだと明記される", async () => {
    render(await Home());
    const labels = screen.getAllByRole("listitem").map((li) => li.querySelector(".rank-label")?.textContent).filter(Boolean);
    expect(labels).toEqual(["第1位 センター", "第2位", "第3位"]);
    expect(screen.getByText("※ 数字はサンプルです")).toBeInTheDocument();
    expect(screen.getByText("第1位 センター")).toBeInTheDocument();
    expect(screen.getByText("1,502 票")).toBeInTheDocument();
  });

  it("ヒーローは回の状態で、バッジと一行の案内が変わる", () => {
    const { rerender } = render(<Hero status={{ kind: "open", title: "第1回", daysToResult: 3 }} />);
    expect(screen.getByText("第1回 開催中")).toBeInTheDocument();
    expect(screen.getByText(/開票まで あと/)).toHaveTextContent("開票まで あと 3 日 / 1日3票まで");
    rerender(<Hero status={{ kind: "open", title: "第1回", daysToResult: 1 }} />);
    expect(screen.getByText(/きょうが投票の最終日/)).toBeInTheDocument();
    rerender(<Hero status={{ kind: "upcoming", title: "第2回", daysToStart: 5 }} />);
    expect(screen.getByText("第2回 まもなく開催")).toBeInTheDocument();
    expect(screen.getByText(/投票開始まで あと/)).toHaveTextContent("投票開始まで あと 5 日");
    rerender(<Hero status={{ kind: "ended", title: "第1回" }} />);
    expect(screen.getByText("第1回 投票終了")).toBeInTheDocument();
    expect(screen.getByText(/投票は終わりました/)).toBeInTheDocument();
    rerender(<Hero status={{ kind: "unavailable" }} />);
    expect(screen.queryByText(/開催中|投票終了/)).toBeNull();
    expect(screen.getByText("1日3票まで")).toBeInTheDocument();
  });
});

import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Hero } from "@/components/home/Hero";
import { TopRanking } from "@/components/home/TopRanking";
import type { RankedJellyfish } from "@/lib/db/queries";
import type { Election } from "@/lib/db/schema";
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

  it("水槽の紹介が出て、水槽づくり(/tank)へ進めるリンクがある。絵は読み上げない", async () => {
    const { container } = render(await Home());
    expect(screen.getByRole("heading", { level: 2, name: "自分だけの水槽をつくろう" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "水槽をつくる" })).toHaveAttribute("href", "/tank");
    expect(container.querySelector(".tank-intro-art")).toHaveAttribute("aria-hidden", "true");
  });

  it("DB に繋がらないと、TOP3 の代わりに案内を出す", async () => {
    render(await Home());
    expect(screen.getByText(/ランキングを読み込めません/)).toBeInTheDocument();
  });

  describe("TOP3", () => {
    const election = { id: 1, slug: "s1", title: "第1回" } as Election;
    const item = (id: number, votes: number, rank: number): RankedJellyfish => ({
      id,
      slug: `jf-${id}`,
      name: `クラゲ${id}`,
      summary: "",
      color: "#ff9ecb",
      imageFile: null,
      imageAlt: null,
      votes,
      rank,
    });
    const rounds = [{ slug: "s1", title: "第1回", latest: true }];
    const items = [item(1, 1502, 1), item(2, 1284, 2), item(3, 1107, 3), item(4, 10, 4)];
    const labels = () =>
      screen.getAllByRole("listitem").map((li) => li.querySelector(".rank-label")?.textContent);

    it("開催中は暫定。上の3件だけを1→2→3の順に出し、詳細と全体へのリンクを付ける", () => {
      render(<TopRanking data={{ status: "ready", election, open: true, daysToResult: 31, items, total: 3903, rounds, voting: true }} />);
      expect(screen.getByRole("heading", { level: 2, name: "いまの暫定ランキング" })).toBeInTheDocument();
      expect(labels()).toEqual(["第1位", "第2位", "第3位"]);
      expect(screen.getByText("1,502 票")).toBeInTheDocument();
      expect(screen.queryByText("クラゲ4")).toBeNull();
      expect(screen.getByRole("link", { name: "クラゲ1" })).toHaveAttribute("href", "/vote/jf-1");
      expect(screen.getByRole("link", { name: "ランキングをすべて見る" })).toHaveAttribute("href", "/ranking");
    });

    it("ひとつ前の回があれば、その結果へのリンクを出す", () => {
      const two = [{ slug: "s2", title: "第2回", latest: true }, ...rounds.map((r) => ({ ...r, latest: false }))];
      const { rerender } = render(<TopRanking data={{ status: "ready", election, open: true, daysToResult: 31, items, total: 3903, rounds, voting: true }} />);
      expect(screen.queryByText(/の結果はこちら/)).toBeNull();
      rerender(<TopRanking data={{ status: "ready", election, open: true, daysToResult: 31, items, total: 3903, rounds: two, voting: true }} />);
      expect(screen.getByRole("link", { name: "第1回の結果はこちら" })).toHaveAttribute("href", "/ranking/s1");
    });

    it("投票が終わったら、その回の結果。1位が1件ならセンター、同票ならセンターなし", () => {
      const { rerender } = render(<TopRanking data={{ status: "ready", election, open: false, daysToResult: null, items, total: 3903, rounds, voting: false }} />);
      expect(screen.getByRole("heading", { level: 2, name: "第1回の結果" })).toBeInTheDocument();
      expect(labels()[0]).toBe("第1位 センター");
      const tied = [item(1, 5, 1), item(2, 5, 1), item(3, 3, 3)];
      rerender(<TopRanking data={{ status: "ready", election, open: false, daysToResult: null, items: tied, total: 13, rounds, voting: false }} />);
      expect(labels()).toEqual(["第1位", "第1位", "第3位"]);
    });

    it("票が0なら一覧を出さず、まだ回がなければその案内", () => {
      const zero = items.map((i) => ({ ...i, votes: 0, rank: 1 }));
      const { rerender } = render(<TopRanking data={{ status: "ready", election, open: true, daysToResult: 31, items: zero, total: 0, rounds, voting: true }} />);
      expect(screen.queryByRole("list")).toBeNull();
      expect(screen.getByText(/まだ票が入っていません/)).toBeInTheDocument();
      rerender(<TopRanking data={{ status: "empty" }} />);
      expect(screen.getByText(/投票が始まると/)).toBeInTheDocument();
    });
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

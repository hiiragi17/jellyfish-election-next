import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OMIKUJI_STORAGE_KEY } from "@/lib/omikuji/omikuji";
import { Omikuji } from "./Omikuji";

const jellyfishes = [{ slug: "mizukurage", name: "ミズクラゲ", summary: "紹介文" }];

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2027-01-01T09:00:00+09:00"));
});
afterEach(() => {
  vi.useRealTimers();
});

describe("Omikuji", () => {
  it("引くと相棒と運勢が出て、投票へのリンクになる。開き直しても同じ結果", () => {
    const first = render(<Omikuji jellyfishes={jellyfishes} votingOpen serverYear="2027" />);
    fireEvent.click(screen.getByRole("button", { name: "おみくじを引く" }));
    const rank = screen.getByRole("heading", { level: 2 });
    expect(rank).toHaveFocus();
    expect(screen.getByText("ミズクラゲ")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "相棒に投票する" })).toHaveAttribute("href", "/vote/mizukurage");
    const text = rank.textContent;
    first.unmount();

    render(<Omikuji jellyfishes={jellyfishes} votingOpen serverYear="2027" />);
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(text);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("前の年の結果は出さず、また引ける", () => {
    localStorage.setItem(OMIKUJI_STORAGE_KEY, JSON.stringify({ year: "2026", slug: "mizukurage", fortune: 0 }));
    render(<Omikuji jellyfishes={jellyfishes} votingOpen serverYear="2027" />);
    expect(screen.getByRole("button", { name: "おみくじを引く" })).toBeInTheDocument();
  });

  it("開催中の回がなければ、投票とは書かない", () => {
    localStorage.setItem(OMIKUJI_STORAGE_KEY, JSON.stringify({ year: "2027", slug: "mizukurage", fortune: 0 }));
    render(<Omikuji jellyfishes={jellyfishes} votingOpen={false} serverYear="2027" />);
    expect(screen.getByRole("link", { name: "相棒のことを見る" })).toHaveAttribute("href", "/vote/mizukurage");
  });
});

import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OMIKUJI_STORAGE_KEY, omikujiStore } from "@/lib/omikuji/omikuji";
import { Omikuji } from "./Omikuji";

const jellyfishes = [{ slug: "mizukurage", name: "ミズクラゲ", summary: "紹介文" }];

beforeEach(() => {
  localStorage.clear();
  // 保存に失敗した結果はモジュールのメモリに残るので、別のウィンドウで消されたときと同じ通知で捨てる
  const unsubscribe = omikujiStore.subscribe(() => {});
  window.dispatchEvent(new StorageEvent("storage", { key: null }));
  unsubscribe();
  vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
  vi.setSystemTime(new Date("2027-01-01T09:00:00+09:00"));
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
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

  it("開いたまま年が明けたら、前の年の結果を下げて、また引ける", () => {
    vi.setSystemTime(new Date("2026-12-31T23:59:00+09:00"));
    render(<Omikuji jellyfishes={jellyfishes} votingOpen serverYear="2026" />);
    fireEvent.click(screen.getByRole("button", { name: "おみくじを引く" }));
    act(() => {
      vi.advanceTimersByTime(2 * 60 * 1000);
    });
    expect(screen.getByRole("button", { name: "おみくじを引く" })).toBeInTheDocument();
    expect(screen.getByText("2027年の運試し")).toBeInTheDocument();
  });

  it("前の年の保存が残っていて書き込みに失敗しても、引いた結果は出る", () => {
    localStorage.setItem(OMIKUJI_STORAGE_KEY, JSON.stringify({ year: "2026", slug: "mizukurage", fortune: 0 }));
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    render(<Omikuji jellyfishes={jellyfishes} votingOpen serverYear="2027" />);
    fireEvent.click(screen.getByRole("button", { name: "おみくじを引く" }));
    expect(screen.getByText("ミズクラゲ")).toBeInTheDocument();
  });

  it("別のウィンドウが先に引いていたら、上書きせずにその結果を出す", () => {
    render(<Omikuji jellyfishes={jellyfishes} votingOpen serverYear="2027" />);
    // storage イベントが届く前に、このウィンドウのボタンが押された状態
    const other = JSON.stringify({ year: "2027", slug: "mizukurage", fortune: 4 });
    localStorage.setItem(OMIKUJI_STORAGE_KEY, other);
    vi.spyOn(Math, "random").mockReturnValue(0);
    fireEvent.click(screen.getByRole("button", { name: "おみくじを引く" }));
    expect(localStorage.getItem(OMIKUJI_STORAGE_KEY)).toBe(other);
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("末吉");
  });

  it("保存できなかった結果より、あとから別のウィンドウが保存した結果を出す", () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    vi.spyOn(Math, "random").mockReturnValue(0);
    render(<Omikuji jellyfishes={jellyfishes} votingOpen serverYear="2027" />);
    fireEvent.click(screen.getByRole("button", { name: "おみくじを引く" }));
    setItem.mockRestore();
    localStorage.setItem(OMIKUJI_STORAGE_KEY, JSON.stringify({ year: "2027", slug: "mizukurage", fortune: 4 }));
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: OMIKUJI_STORAGE_KEY }));
    });
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("末吉");
  });
});

import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { delayBefore, FIRST_PLACE_MS, revealGroups, START_MS, STEP_MS } from "@/lib/ranking/reveal";
import { RevealShow } from "./RevealShow";

const item = (id: number, rank: number, votes = 20 - rank) => ({ id, slug: `kurage-${id}`, name: `名${id}`, votes, color: "#ff9ecb", rank });

function stubMotion(reduce: boolean) {
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: reduce && q.includes("reduce"), addEventListener() {}, removeEventListener() {} }));
}

beforeEach(() => {
  // jsdom には dialog の showModal / close がない
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
  stubMotion(false);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("revealGroups", () => {
  it("第10位以内を、低い順位から並べる。同票は同じ組にする。11位以下は入れない", () => {
    const items = [item(1, 1), item(2, 1), item(3, 3), ...Array.from({ length: 9 }, (_, i) => item(10 + i, 4 + i))];
    const groups = revealGroups(items);
    expect(groups.map((g) => g.rank)).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 1]);
    expect(groups.at(-1)?.items.map((i) => i.name)).toEqual(["名1", "名2"]);
    // 画面に渡すのは発表に使う項目だけ
    expect(Object.keys(groups[0].items[0]).sort()).toEqual(["color", "id", "name", "slug", "votes"]);
  });

  it("票が入っていないクラゲは発表しない(0票の同順位が何十匹も並ばない)", () => {
    const groups = revealGroups([item(1, 1, 3), item(2, 2, 0), item(3, 2, 0)]);
    expect(groups.map((g) => g.rank)).toEqual([1]);
  });

  it("第1位の前だけ、少しためる", () => {
    const groups = revealGroups([item(1, 1), item(2, 2), item(3, 3)]);
    expect(delayBefore(groups, 0)).toBe(START_MS);
    expect(delayBefore(groups, 1)).toBe(STEP_MS);
    expect(delayBefore(groups, 2)).toBe(FIRST_PLACE_MS);
  });

  it("票が入ったのが第1位だけでも、第1位の前は長めに待つ", () => {
    expect(delayBefore(revealGroups([item(1, 1)]), 0)).toBe(FIRST_PLACE_MS);
  });
});

describe("RevealShow", () => {
  const groups = revealGroups([item(1, 1), item(2, 2), item(3, 3)]);

  it("ボタンを押すと、第3位 → 第2位 → 第1位 の順に自動でめくり、読み上げる。第1位で泡が出る", async () => {
    vi.useFakeTimers();
    const { container } = render(<RevealShow title="第1回" groups={groups} />);
    fireEvent.click(screen.getByRole("button", { name: /結果発表を見る/ }));
    expect(container.querySelector("dialog")).toHaveAttribute("open");
    expect(screen.queryByText("名3")).toBeNull();

    await act(async () => vi.advanceTimersByTime(START_MS));
    expect(screen.getByText("名3")).toBeInTheDocument();
    expect(screen.queryByText("名2")).toBeNull();
    expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent("第3位、名3、17 票");

    await act(async () => vi.advanceTimersByTime(STEP_MS));
    expect(screen.getByText("名2")).toBeInTheDocument();
    expect(screen.getByText("いよいよ第1位は…")).toBeInTheDocument();
    expect(container.querySelector(".reveal-bubbles")).toBeNull();

    await act(async () => vi.advanceTimersByTime(FIRST_PLACE_MS));
    expect(screen.getByText("名1")).toBeInTheDocument();
    expect(container.querySelector(".reveal-bubbles")).not.toBeNull();
    // 泡の大きさ・遅れは計算済みの値で渡す(CSS の calc() は剰余を使えない)
    const bubble = container.querySelector<HTMLElement>(".reveal-bubbles i:last-child")!;
    expect(bubble.style.getPropertyValue("--size")).toBe("16px");
    expect(bubble.style.getPropertyValue("--delay")).toBe("0.4s");
    // 新しく出た順位を上に積む
    const ranks = [...container.querySelectorAll(".reveal-rank")].map((e) => e.textContent);
    expect(ranks).toEqual(["第1位", "第2位", "第3位"]);
    expect(screen.getByRole("button", { name: "とじる" })).toBeInTheDocument();
  });

  it("『すべて表示』で最後まで飛ばせる。とじると最初に戻る", async () => {
    const { container } = render(<RevealShow title="第1回" groups={groups} />);
    fireEvent.click(screen.getByRole("button", { name: /結果発表を見る/ }));
    fireEvent.click(screen.getByRole("button", { name: "すべて表示" }));
    expect(screen.getByText("名1")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "とじる" }));
    expect(container.querySelector("dialog")).not.toHaveAttribute("open");
    expect(screen.queryByText("名1")).toBeNull();
  });

  it("動きを減らす設定では、演出のボタンを出さない(結果はページにそのまま出ている)", () => {
    stubMotion(true);
    render(<RevealShow title="第1回" groups={groups} />);
    expect(screen.queryByRole("button", { name: /結果発表を見る/ })).toBeNull();
  });

  it("動きを減らす設定を途中で切り替えると、ボタンの出し入れも変わる", () => {
    let reduce = true;
    const listeners = new Set<() => void>();
    vi.stubGlobal("matchMedia", () => ({
      get matches() {
        return reduce;
      },
      addEventListener: (_: string, fn: () => void) => listeners.add(fn),
      removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
    }));
    const { unmount } = render(<RevealShow title="第1回" groups={groups} />);
    expect(screen.queryByRole("button", { name: /結果発表を見る/ })).toBeNull();

    act(() => {
      reduce = false;
      listeners.forEach((fn) => fn());
    });
    expect(screen.getByRole("button", { name: /結果発表を見る/ })).toBeInTheDocument();

    act(() => {
      reduce = true;
      listeners.forEach((fn) => fn());
    });
    expect(screen.queryByRole("button", { name: /結果発表を見る/ })).toBeNull();

    unmount();
    expect(listeners.size).toBe(0);
  });
});

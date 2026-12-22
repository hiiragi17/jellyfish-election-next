import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VotedBadge } from "./VotedBadge";
import { jstDay, votedTodayStore } from "@/lib/vote/voted-today";

beforeEach(() => {
  localStorage.clear();
});

describe("VotedBadge(ランキングの、きょう入れたクラゲの印)", () => {
  it("入れていないクラゲには、何も出さない", () => {
    const { container } = render(<VotedBadge jellyfishId={1} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("きょう入れたクラゲには、『きょう N 票、入れたよ』を出す。別のクラゲには出さない", () => {
    localStorage.setItem(`jf-voted:${jstDay(Date.now())}:1:a`, "1");
    localStorage.setItem(`jf-voted:${jstDay(Date.now())}:1:b`, "1");
    render(
      <>
        <VotedBadge jellyfishId={1} />
        <VotedBadge jellyfishId={2} />
      </>,
    );
    expect(screen.getByText(/票、入れたよ/)).toHaveTextContent("きょう 2 票、入れたよ");
    expect(screen.getAllByText(/票、入れたよ/)).toHaveLength(1);
  });

  it("前の日の記録は、出さない", () => {
    localStorage.setItem("jf-voted:2000-01-01:1:old", "1");
    const { container } = render(<VotedBadge jellyfishId={1} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("ページを開いたまま、別の場所(投票ページ)で投票すると、再読み込みなしで印が出る", () => {
    const { container } = render(<VotedBadge jellyfishId={3} />);
    expect(container).toBeEmptyDOMElement();
    act(() => {
      votedTodayStore.add(3, jstDay(Date.now()));
    });
    expect(screen.getByText(/票、入れたよ/)).toHaveTextContent("きょう 1 票、入れたよ");
  });
});

describe("VotedBadge: 日付をまたぐと、前の日の印が消える(VoteList がないページでも)", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("開いたまま JST 0:00 をまたぐと、前の日の印が、再読み込みなしで消える。ブラウザの記録も消える", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-19T14:50:00Z")); // JST 23:50
    localStorage.setItem("jf-voted:2026-12-19:1:abc", "1");
    render(<VotedBadge jellyfishId={1} />);
    expect(screen.getByText(/票、入れたよ/)).toHaveTextContent("きょう 1 票、入れたよ");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(11 * 60 * 1000); // JST 0:01
    });
    expect(screen.queryByText(/票、入れたよ/)).not.toBeInTheDocument();
    expect(localStorage.getItem("jf-voted:2026-12-19:1:abc")).toBeNull();
  });

  it("開いたままのタブに戻ったとき(visibilitychange)も、日付が変わっていれば、前の日の印が消える", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-19T14:50:00Z")); // JST 23:50
    localStorage.setItem("jf-voted:2026-12-19:1:abc", "1");
    render(<VotedBadge jellyfishId={1} />);
    expect(screen.getByText(/票、入れたよ/)).toBeInTheDocument();

    // タイマーが走らないまま、時刻だけが進んだ(スリープ中など)あとに、タブに戻る
    vi.setSystemTime(new Date("2026-12-19T15:30:00Z")); // JST 0:30
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(screen.queryByText(/票、入れたよ/)).not.toBeInTheDocument();
  });

  it("表示がなくなったら(購読が終わったら)、タイマーも残さない", () => {
    vi.useFakeTimers();
    const { unmount } = render(<VotedBadge jellyfishId={1} />);
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});

import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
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

import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LUCKY_SPOT } from "@/lib/omikuji/omikuji";
import { voiceOf } from "@/lib/omikuji/voices";
import { Omikuji } from "./Omikuji";

const jellyfishes = [
  { slug: "mizukurage", name: "ミズクラゲ", summary: "紹介文1" },
  { slug: "takokurage", name: "タコクラゲ", summary: "紹介文2" },
];
const URL = "https://example.test/omikuji";
const name = () => document.querySelector(".omikuji-name")?.textContent;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2027-01-01T09:00:00+09:00"));
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Omikuji", () => {
  it("引くと運勢・相棒・ラッキースポットが出て、投票へのリンクになる", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    render(<Omikuji jellyfishes={jellyfishes} votingOpen shareUrl={URL} />);
    fireEvent.click(screen.getByRole("button", { name: "おみくじを引く" }));
    const rank = screen.getByRole("heading", { level: 2 });
    expect(rank).toHaveTextContent("2027年の運勢大吉");
    expect(rank).toHaveFocus();
    expect(name()).toBe("ミズクラゲ");
    expect(screen.getByText(LUCKY_SPOT)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "相棒に投票する" })).toHaveAttribute("href", "/vote/mizukurage");
  });

  it("引く前は、かざりのクラゲが3匹いて、引くと相棒の1匹になる", () => {
    const { container } = render(<Omikuji jellyfishes={jellyfishes} votingOpen shareUrl={URL} />);
    expect(container.querySelectorAll('.omikuji-waiting[aria-hidden="true"] .sp-kurage')).toHaveLength(3);
    fireEvent.click(screen.getByRole("button", { name: "おみくじを引く" }));
    expect(container.querySelector(".omikuji-waiting")).toBeNull();
  });

  it("もう一度引くと、直前と違うクラゲが出る", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    render(<Omikuji jellyfishes={jellyfishes} votingOpen shareUrl={URL} />);
    fireEvent.click(screen.getByRole("button", { name: "おみくじを引く" }));
    expect(name()).toBe("ミズクラゲ");
    fireEvent.click(screen.getByRole("button", { name: "もう一度引く" }));
    expect(name()).toBe("タコクラゲ");
    expect(screen.getByRole("heading", { level: 2 })).toHaveFocus();
    fireEvent.click(screen.getByRole("button", { name: "もう一度引く" }));
    expect(name()).toBe("ミズクラゲ");
  });

  it("開催中の回がなければ、投票とは書かない", () => {
    render(<Omikuji jellyfishes={jellyfishes} votingOpen={false} shareUrl={URL} />);
    fireEvent.click(screen.getByRole("button", { name: "おみくじを引く" }));
    expect(screen.getByRole("link", { name: "相棒のことを見る" })).toBeInTheDocument();
  });

  it("相棒のひとことと、結果を共有するリンクが出る", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    render(<Omikuji jellyfishes={jellyfishes} votingOpen shareUrl={URL} />);
    fireEvent.click(screen.getByRole("button", { name: "おみくじを引く" }));
    expect(screen.getByText(`「${voiceOf("mizukurage")}」`)).toBeInTheDocument();
    const href = new globalThis.URL(screen.getByRole("link", { name: /Xで共有/ }).getAttribute("href")!);
    expect(href.searchParams.get("text")).toBe("クラゲ総選挙のおみくじで、2027年の運勢は大吉!相棒はミズクラゲ #クラゲ総選挙 #クラゲおみくじ");
    expect(href.searchParams.get("url")).toBe(`${URL}/2027-0-mizukurage`);
  });

  it("大吉だけ、クラゲの群れの特別演出になる", () => {
    const random = vi.spyOn(Math, "random").mockReturnValue(0);
    render(<Omikuji jellyfishes={jellyfishes} votingOpen shareUrl={URL} />);
    fireEvent.click(screen.getByRole("button", { name: "おみくじを引く" }));
    expect(screen.getByText("クラゲの群れがお祝い中")).toBeInTheDocument();
    expect(document.querySelectorAll(".omikuji-swarm").length).toBeGreaterThan(0);
    random.mockReturnValue(0.99);
    fireEvent.click(screen.getByRole("button", { name: "もう一度引く" }));
    expect(screen.queryByText("クラゲの群れがお祝い中")).toBeNull();
    expect(document.querySelector(".omikuji-swarm")).toBeNull();
  });
});

import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TankJellyfish } from "@/lib/tank/page-data";
import { TankMaker } from "./TankMaker";

const LIST: TankJellyfish[] = [
  { id: 1, slug: "mizukurage", name: "ミズクラゲ", summary: "いちばん身近なクラゲ。", taxClass: "鉢虫綱", scientificName: null },
  { id: 2, slug: "akakurage", name: "アカクラゲ", summary: "赤茶色のしま模様。", taxClass: "鉢虫綱", scientificName: null },
];

function openWatch() {
  const { container } = render(<TankMaker jellyfishes={LIST} />);
  const list = within(screen.getByRole("region", { name: "クラゲの一覧" }));
  fireEvent.click(list.getByRole("button", { name: /ミズクラゲ/ }));
  fireEvent.click(list.getByRole("button", { name: /アカクラゲ/ }));
  const nav = screen.getByRole("navigation", { name: "水槽づくりの手順" });
  fireEvent.click(within(nav).getByRole("button", { name: /ながめる/ }));
  return container;
}

// 保存(#96)が次のテストに残らないようにする
beforeEach(() => localStorage.clear());

describe("手順3「ながめる」と紹介カード", () => {
  it("slug が constructor のクラゲを選んでいなくても、ながめるの一覧や匹数に混ざらない", () => {
    const list2: TankJellyfish[] = [
      ...LIST,
      { id: 3, slug: "constructor", name: "コンストラクタ", summary: "検査用。", taxClass: null, scientificName: null },
    ];
    render(<TankMaker jellyfishes={list2} />);
    const pick = within(screen.getByRole("region", { name: "クラゲの一覧" }));
    fireEvent.click(pick.getByRole("button", { name: /ミズクラゲ/ }));
    const nav = screen.getByRole("navigation", { name: "水槽づくりの手順" });
    fireEvent.click(within(nav).getByRole("button", { name: /ながめる/ }));
    expect(screen.getByText(/^1 匹$/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /コンストラクタ/ })).toBeNull();
  });

  it("水槽の名前(見出し)と、泳ぎの速さ・名前表示の操作が出る", () => {
    const c = openWatch();
    const title = screen.getByRole("heading", { level: 1, name: "わたしのクラゲ水槽" });
    // 名前の行を別に並べず、見出しだけにする
    expect(screen.getAllByText("わたしのクラゲ水槽")).toHaveLength(1);
    // 水槽の中に置くとクラゲが札の裏を泳ぐので、水槽の外(上)にある
    expect(title.closest(".tk-tank")).toBeNull();
    expect(title.compareDocumentPosition(c.querySelector(".tk-tank")!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole("button", { name: "ふつう" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "ゆっくり" }));
    expect(screen.getByRole("button", { name: "ゆっくり" })).toHaveAttribute("aria-pressed", "true");
    expect(c.querySelectorAll(".tk-name")).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "名前を表示" }));
    expect(c.querySelectorAll(".tk-name")).toHaveLength(2);
  });

  it("設定(速さ・名前・音)の行に、画面を移るボタンを混ぜない。別の行に置く", () => {
    const c = openWatch();
    const settings = c.querySelector<HTMLElement>(".tk-watch-bar")!;
    const actions = c.querySelector<HTMLElement>(".tk-watch-actions")!;
    expect(within(settings).getByRole("button", { name: "ゆっくり" })).toBeInTheDocument();
    expect(within(settings).queryByRole("button", { name: "水槽をととのえる" })).toBeNull();
    expect(within(actions).getByRole("button", { name: "水槽をととのえる" })).toBeInTheDocument();
  });

  it("名前をつけたら、その名前が見出しになり、既定の名前は出ない。手順1・2では既定の見出し", () => {
    render(<TankMaker jellyfishes={LIST} />);
    const list = within(screen.getByRole("region", { name: "クラゲの一覧" }));
    fireEvent.click(list.getByRole("button", { name: /ミズクラゲ/ }));
    const nav = screen.getByRole("navigation", { name: "水槽づくりの手順" });
    fireEvent.click(within(nav).getByRole("button", { name: /水槽をととのえる/ }));
    fireEvent.change(screen.getByLabelText("水槽の名前"), { target: { value: "ゆらゆら" } });
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("わたしのクラゲ水槽");
    fireEvent.click(within(nav).getByRole("button", { name: /ながめる/ }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("ゆらゆら");
    expect(screen.queryByText("わたしのクラゲ水槽")).toBeNull();
  });

  it("クラゲを押すと、DB の紹介文・投票ページへのリンクが出て、フォーカスが移る", () => {
    openWatch();
    const fish = screen.getByRole("button", { name: "ミズクラゲの紹介を見る" });
    fish.focus();
    fireEvent.click(fish);
    const dialog = screen.getByRole("dialog", { name: "ミズクラゲ" });
    expect(within(dialog).getByText("いちばん身近なクラゲ。")).toBeInTheDocument();
    expect(within(dialog).getByText("鉢クラゲ")).toBeInTheDocument();
    expect(within(dialog).getByRole("link", { name: "このクラゲに投票する" })).toHaveAttribute("href", "/vote/mizukurage");
    expect(dialog).toHaveFocus();
  });

  it("閉じるボタンと Esc で閉じ、フォーカスが押したクラゲに戻る", () => {
    openWatch();
    const fish = screen.getByRole("button", { name: "アカクラゲの紹介を見る" });
    fireEvent.click(fish);
    fireEvent.click(screen.getByRole("button", { name: "閉じる" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(fish).toHaveFocus();

    fireEvent.click(fish);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    act(() => {
      fireEvent.keyDown(document, { key: "Escape" });
    });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(fish).toHaveFocus();
  });

  it("下の一覧の名前からも紹介が開く", () => {
    openWatch();
    const list = within(screen.getByRole("region", { name: /^この水槽のクラゲ/ }));
    fireEvent.click(list.getByRole("button", { name: /アカクラゲ/ }));
    expect(screen.getByRole("dialog", { name: "アカクラゲ" })).toBeInTheDocument();
  });

  it("横長・たて長の水槽では、紹介カードが水槽の中にある。まるい水槽では外にある", () => {
    const c = openWatch();
    fireEvent.click(screen.getByRole("button", { name: "ミズクラゲの紹介を見る" }));
    expect(c.querySelector(".tk-tank .tk-focus")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "閉じる" }));

    const nav = screen.getByRole("navigation", { name: "水槽づくりの手順" });
    fireEvent.click(within(nav).getByRole("button", { name: /水槽をととのえる/ }));
    fireEvent.click(screen.getByRole("button", { name: "まるい水槽" }));
    fireEvent.click(screen.getByRole("button", { name: "この水槽をながめる" }));
    fireEvent.click(screen.getByRole("button", { name: "ミズクラゲの紹介を見る" }));
    expect(c.querySelector(".tk-tank .tk-focus")).toBeNull();
    expect(c.querySelector(".tk-focus-out")).not.toBeNull();
  });

  it("カードを開いたまま、同じクラゲをもう一度選んでも、フォーカスがカードに移る", () => {
    openWatch();
    fireEvent.click(screen.getByRole("button", { name: "ミズクラゲの紹介を見る" }));
    const card = screen.getByRole("dialog", { name: "ミズクラゲ" });
    expect(card).toHaveFocus();
    // Tab で一覧へ動いたあと、同じクラゲを選ぶ
    const list = within(screen.getByRole("region", { name: /^この水槽のクラゲ/ }));
    const chip = list.getByRole("button", { name: /ミズクラゲ/ });
    chip.focus();
    expect(chip).toHaveFocus();
    fireEvent.click(chip);
    expect(screen.getByRole("dialog", { name: "ミズクラゲ" })).toHaveFocus();
  });

  describe("スマホ幅", () => {
    afterEach(() => vi.unstubAllGlobals());

    it("横長の水槽でも、紹介カードは水槽の外に出る(低い水槽で切れないように)", () => {
      vi.stubGlobal("matchMedia", (q: string) => ({ matches: true, media: q, addEventListener() {}, removeEventListener() {} }));
      const c = openWatch();
      fireEvent.click(screen.getByRole("button", { name: "ミズクラゲの紹介を見る" }));
      expect(c.querySelector(".tk-tank .tk-focus")).toBeNull();
      expect(c.querySelector(".tk-focus-out")).not.toBeNull();
    });

    it("たて長の水槽は、スマホ幅でも紹介カードが水槽の中にある(高さがあるので切れない)", () => {
      vi.stubGlobal("matchMedia", (q: string) => ({ matches: true, media: q, addEventListener() {}, removeEventListener() {} }));
      const c = openWatch();
      const nav = screen.getByRole("navigation", { name: "水槽づくりの手順" });
      fireEvent.click(within(nav).getByRole("button", { name: /水槽をととのえる/ }));
      fireEvent.click(screen.getByRole("button", { name: "たて長の水槽" }));
      fireEvent.click(screen.getByRole("button", { name: "この水槽をながめる" }));
      fireEvent.click(screen.getByRole("button", { name: "ミズクラゲの紹介を見る" }));
      expect(c.querySelector(".tk-tank .tk-focus")).not.toBeNull();
      expect(c.querySelector(".tk-focus-out")).toBeNull();
    });
  });
});

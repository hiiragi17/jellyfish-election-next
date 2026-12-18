import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { StrictMode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TankJellyfish } from "@/lib/tank/page-data";
import { TankMaker } from "./TankMaker";

let nextId = 1;
const J = (slug: string, name: string, taxClass: string | null): TankJellyfish => ({ id: nextId++, slug, name, summary: `${name}の紹介`, taxClass, scientificName: null });
const LIST = [
  J("mizukurage", "ミズクラゲ", "鉢虫綱"),
  J("akakurage", "アカクラゲ", "鉢虫綱"),
  J("kabutokurage", "カブトクラゲ", "有触手綱"),
  J("andonkurage", "アンドンクラゲ", "箱虫綱"),
  J("tamakurage", "タマクラゲ", "ヒドロ虫綱"),
  J("hogekurage", "ほげクラゲ", null),
];
// 一覧のカードだけ(トレーの「◯◯を1匹ふやす」と区別する)
const card = (name: string) => within(screen.getByRole("region", { name: "クラゲの一覧" })).getByRole("button", { name: new RegExp(name) });

// 保存(#114): 水槽と世代は、1つの記録に入る。「ぜんぶ外す」のあとは、空の記録が残る
const saved = () => JSON.parse(localStorage.getItem("jellyfish-election:tank") ?? "null");
const remoteSave = (gen: number, picks: Record<string, number>, config: Record<string, unknown> = {}) =>
  localStorage.setItem("jellyfish-election:tank", JSON.stringify({ v: 1, gen, picks, config }));

// 保存(#96)が次のテストに残らないようにする
beforeEach(() => localStorage.clear());

describe("TankMaker 手順1「クラゲをえらぶ」", () => {
  it("最初はクラゲが 0 匹で、手順 2・3 は押せない", () => {
    render(<TankMaker jellyfishes={LIST} />);
    const nav = screen.getByRole("navigation", { name: "水槽づくりの手順" });
    expect(within(nav).getByRole("button", { name: /水槽をととのえる/ })).toBeDisabled();
    expect(within(nav).getByRole("button", { name: /ながめる/ })).toBeDisabled();
    expect(screen.getByText("一覧のクラゲをタップすると、ここに入ります。")).toBeInTheDocument();
  });

  it("カードを押すと追加され、バッジとトレーに出る。もう一度押すと減る", () => {
    render(<TankMaker jellyfishes={LIST} />);
    fireEvent.click(card("ミズクラゲ"));
    expect(card("ミズクラゲ")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("×1")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "ミズクラゲを1匹ふやす" }));
    expect(screen.getByText("×2")).toBeInTheDocument();
    fireEvent.click(card("ミズクラゲ"));
    expect(screen.getByText("×1")).toBeInTheDocument();
    fireEvent.click(card("ミズクラゲ"));
    expect(card("ミズクラゲ")).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByText("×1")).toBeNull();
  });

  it("同じ種は5匹まで。＋が無効になる", () => {
    render(<TankMaker jellyfishes={LIST} />);
    fireEvent.click(card("ミズクラゲ"));
    const plus = screen.getByRole("button", { name: "ミズクラゲを1匹ふやす" });
    for (let i = 0; i < 6; i++) fireEvent.click(plus);
    expect(screen.getByText("×5")).toBeInTheDocument();
    expect(plus).toBeDisabled();
  });

  it("合計12匹まで。いっぱいになると、まだ選んでいないカードが無効になる", () => {
    render(<TankMaker jellyfishes={LIST} />);
    for (const n of ["ミズクラゲ", "アカクラゲ", "カブトクラゲ"]) {
      fireEvent.click(card(n));
      const plus = screen.getByRole("button", { name: `${n}を1匹ふやす` });
      for (let i = 0; i < 3; i++) fireEvent.click(plus);
    }
    expect(screen.getByText("12", { selector: "strong" })).toBeInTheDocument();
    expect(screen.getByText("水槽がいっぱいになりました。")).toBeInTheDocument();
    expect(card("アンドンクラゲ")).toBeDisabled();
    // 選んでいるカードは押せる(減らせる)
    expect(card("ミズクラゲ")).toBeEnabled();
    expect(screen.getByRole("button", { name: "ミズクラゲを1匹ふやす" })).toBeDisabled();
  });

  it("絞り込み。件数が出て、分類(綱)で絞れる", () => {
    render(<TankMaker jellyfishes={LIST} />);
    expect(screen.getByRole("button", { name: /^すべて\s*6$/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /^鉢クラゲ\s*2$/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^クシクラゲ/ }));
    expect(card("カブトクラゲ")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^ミズクラゲ/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /^箱・十文字/ }));
    expect(card("アンドンクラゲ")).toBeInTheDocument();
  });

  it("「ぜんぶ外す」で空に戻る", () => {
    render(<TankMaker jellyfishes={LIST} />);
    fireEvent.click(card("ミズクラゲ"));
    fireEvent.click(screen.getByRole("button", { name: "ぜんぶ外す" }));
    expect(card("ミズクラゲ")).toHaveAttribute("aria-pressed", "false");
  });

  it("手順2へ進める。そこから手順1に戻れる", () => {
    render(<TankMaker jellyfishes={LIST} />);
    fireEvent.click(card("ミズクラゲ"));
    const nav = screen.getByRole("navigation", { name: "水槽づくりの手順" });
    fireEvent.click(within(nav).getByRole("button", { name: /水槽をととのえる/ }));
    expect(within(nav).getByRole("button", { name: /水槽をととのえる/ })).toHaveAttribute("aria-current", "step");
    fireEvent.click(within(nav).getByRole("button", { name: /クラゲをえらぶ/ }));
    expect(card("ミズクラゲ")).toHaveAttribute("aria-pressed", "true");
  });
});

describe("TankMaker の保存(#96)", () => {
  it("保存した中身を、表示したあとで復元する", () => {
    localStorage.setItem("jellyfish-election:tank", JSON.stringify({ v: 1, picks: { akakurage: 2, gone: 1 }, config: { shape: "tall" } }));
    render(<TankMaker jellyfishes={LIST} />);
    expect(card("アカクラゲ")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("×2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "アカクラゲを1匹ふやす" })).toBeInTheDocument();
  });

  it("開発時の Strict Mode(2回マウント)でも、保存した水槽が消えない", () => {
    localStorage.setItem("jellyfish-election:tank", JSON.stringify({ v: 1, picks: { akakurage: 2 }, config: { shape: "tall" } }));
    render(
      <StrictMode>
        <TankMaker jellyfishes={LIST} />
      </StrictMode>,
    );
    expect(card("アカクラゲ")).toHaveAttribute("aria-pressed", "true");
    expect(JSON.parse(localStorage.getItem("jellyfish-election:tank")!)).toMatchObject({ picks: { akakurage: 2 } });
  });

  it("壊れた保存でも落ちずに、空の状態から始まる", () => {
    localStorage.setItem("jellyfish-election:tank", "{こわれた");
    render(<TankMaker jellyfishes={LIST} />);
    expect(card("ミズクラゲ")).toHaveAttribute("aria-pressed", "false");
  });

  it("変更すると少しあとに保存され、「ぜんぶ外す」で空になる", () => {
    vi.useFakeTimers();
    try {
      render(<TankMaker jellyfishes={LIST} />);
      fireEvent.click(card("ミズクラゲ"));
      act(() => void vi.advanceTimersByTime(400));
      expect(JSON.parse(localStorage.getItem("jellyfish-election:tank")!)).toMatchObject({ v: 1, picks: { mizukurage: 1 } });
      fireEvent.click(screen.getByRole("button", { name: "ぜんぶ外す" }));
      act(() => void vi.advanceTimersByTime(400));
      expect(saved()).toMatchObject({ v: 1, picks: {} });
    } finally {
      vi.useRealTimers();
    }
  });

  it("保存の待ち時間のうちにページを離れても、最後の変更が残る", () => {
    vi.useFakeTimers();
    try {
      const { unmount } = render(<TankMaker jellyfishes={LIST} />);
      fireEvent.click(card("ミズクラゲ"));
      unmount();
      expect(JSON.parse(localStorage.getItem("jellyfish-election:tank")!)).toMatchObject({ picks: { mizukurage: 1 } });
    } finally {
      vi.useRealTimers();
    }
  });

  it("「ぜんぶ外す」の直後にページを離れても、空の保存になる", () => {
    localStorage.setItem("jellyfish-election:tank", JSON.stringify({ v: 1, picks: { akakurage: 2 }, config: {} }));
    vi.useFakeTimers();
    try {
      const { unmount } = render(<TankMaker jellyfishes={LIST} />);
      fireEvent.click(screen.getByRole("button", { name: "ぜんぶ外す" }));
      unmount();
      expect(saved()).toMatchObject({ v: 1, picks: {} });
    } finally {
      vi.useRealTimers();
    }
  });

  it("操作していなければ、復元しただけでは保存を書き換えない(古いカタログで開いても、見えない種が消えない)", () => {
    const raw = JSON.stringify({ v: 1, picks: { akakurage: 2, shinshu: 1 }, config: { shape: "tall" } });
    localStorage.setItem("jellyfish-election:tank", raw);
    vi.useFakeTimers();
    try {
      const { unmount } = render(<TankMaker jellyfishes={LIST} />);
      act(() => void vi.advanceTimersByTime(400));
      unmount();
      expect(localStorage.getItem("jellyfish-election:tank")).toBe(raw);
    } finally {
      vi.useRealTimers();
    }
  });

  it("別のタブで「ぜんぶ外す」をしたら、このタブも空になり、設定を変えても古い中身を書き戻さない", () => {
    localStorage.setItem("jellyfish-election:tank", JSON.stringify({ v: 1, picks: { akakurage: 2 }, config: {} }));
    vi.useFakeTimers();
    try {
      const { unmount } = render(<TankMaker jellyfishes={LIST} />);
      expect(card("アカクラゲ")).toHaveAttribute("aria-pressed", "true");
      // 別のタブが保存を消した
      localStorage.removeItem("jellyfish-election:tank");
      act(() => void window.dispatchEvent(new StorageEvent("storage", { key: "jellyfish-election:tank", newValue: null })));
      expect(card("アカクラゲ")).toHaveAttribute("aria-pressed", "false");
      act(() => void vi.advanceTimersByTime(400));
      unmount();
      expect(localStorage.getItem("jellyfish-election:tank")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("別のタブで消された直後に、動き出していた保存タイマーがあっても、消えた保存を復活させない(自分の追加だけが残る)", () => {
    vi.useFakeTimers();
    try {
      const { unmount } = render(<TankMaker jellyfishes={LIST} />);
      fireEvent.click(card("ミズクラゲ"));
      // 別のタブが消した。画面への反映(commit)より先に、タイマーが満了する順番を作る
      act(() => {
        localStorage.removeItem("jellyfish-election:tank");
        localStorage.setItem("jellyfish-election:tank:gen", "1");
        window.dispatchEvent(new StorageEvent("storage", { key: "jellyfish-election:tank", newValue: null }));
        vi.advanceTimersByTime(400);
      });
      // 読み直した上に、このタブで押した「ミズクラゲ」だけを重ねて、もう一度保存する
      act(() => void vi.advanceTimersByTime(400));
      expect(JSON.parse(localStorage.getItem("jellyfish-election:tank")!).picks).toEqual({ mizukurage: 1 });
      unmount();
      expect(JSON.parse(localStorage.getItem("jellyfish-election:tank")!).picks).toEqual({ mizukurage: 1 });
    } finally {
      vi.useRealTimers();
    }
  });

  it("遅れて動いた古い「ぜんぶ外す」は、別のタブの新しい保存を消さない(#112)", () => {
    localStorage.setItem("jellyfish-election:tank", JSON.stringify({ v: 1, picks: { akakurage: 2 }, config: {} }));
    vi.useFakeTimers();
    try {
      const { unmount } = render(<TankMaker jellyfishes={LIST} />);
      fireEvent.click(screen.getByRole("button", { name: "ぜんぶ外す" }));
      // 別のタブが、新しい水槽を保存した。storage イベントは、このタブのタイマーより後に届く
      act(() => {
        localStorage.setItem("jellyfish-election:tank", JSON.stringify({ v: 1, picks: { mizukurage: 3 }, config: {} }));
        localStorage.setItem("jellyfish-election:tank:gen", "5");
        vi.advanceTimersByTime(400);
      });
      expect(JSON.parse(localStorage.getItem("jellyfish-election:tank")!).picks).toEqual({ mizukurage: 3 });
      expect(localStorage.getItem("jellyfish-election:tank:gen")).toBe("5");
      // 画面も、別のタブの水槽に追いつく
      expect(card("ミズクラゲ")).toHaveAttribute("aria-pressed", "true");
      expect(card("アカクラゲ")).toHaveAttribute("aria-pressed", "false");
      // ページを離れる確定でも、消さない
      unmount();
      expect(JSON.parse(localStorage.getItem("jellyfish-election:tank")!).picks).toEqual({ mizukurage: 3 });
    } finally {
      vi.useRealTimers();
    }
  });

  it("ページを離れる確定(pagehide)で衝突しても、古い「ぜんぶ外す」は別のタブの保存を消さない(#112)", () => {
    localStorage.setItem("jellyfish-election:tank", JSON.stringify({ v: 1, picks: { akakurage: 2 }, config: {} }));
    vi.useFakeTimers();
    try {
      render(<TankMaker jellyfishes={LIST} />);
      fireEvent.click(screen.getByRole("button", { name: "ぜんぶ外す" }));
      localStorage.setItem("jellyfish-election:tank", JSON.stringify({ v: 1, picks: { mizukurage: 3 }, config: {} }));
      localStorage.setItem("jellyfish-election:tank:gen", "5");
      act(() => void window.dispatchEvent(new Event("pagehide")));
      expect(JSON.parse(localStorage.getItem("jellyfish-election:tank")!).picks).toEqual({ mizukurage: 3 });
    } finally {
      vi.useRealTimers();
    }
  });

  it("別のタブの保存の通知が、続けて2回届いても、間に押した「ぜんぶ外す」は捨てられない(#112)", () => {
    localStorage.setItem("jellyfish-election:tank", JSON.stringify({ v: 1, picks: { akakurage: 1 }, config: {} }));
    vi.useFakeTimers();
    try {
      render(<TankMaker jellyfishes={LIST} />);
      remoteSave(3, { mizukurage: 2 });
      act(() => void window.dispatchEvent(new StorageEvent("storage", { key: "jellyfish-election:tank" })));
      expect(card("ミズクラゲ")).toHaveAttribute("aria-pressed", "true");
      // 追いついたあとに、利用者が「ぜんぶ外す」を押す
      fireEvent.click(screen.getByRole("button", { name: "ぜんぶ外す" }));
      expect(card("ミズクラゲ")).toHaveAttribute("aria-pressed", "false");
      // 同じ保存の通知が、もう一度届いても、もう追いついているので、水槽を復活させない
      act(() => void window.dispatchEvent(new StorageEvent("storage", { key: "jellyfish-election:tank" })));
      expect(card("ミズクラゲ")).toHaveAttribute("aria-pressed", "false");
      act(() => void vi.advanceTimersByTime(400));
      expect(saved()).toMatchObject({ gen: 4, picks: {} });
    } finally {
      vi.useRealTimers();
    }
  });

  it("旧版のタブが同じ内容を保存し直して、別キーの世代だけが進んでも、そのあとに押した「ぜんぶ外す」を捨てない(#114)", () => {
    localStorage.setItem("jellyfish-election:tank", JSON.stringify({ v: 1, picks: { mizukurage: 2 }, config: {} }));
    vi.useFakeTimers();
    try {
      render(<TankMaker jellyfishes={LIST} />);
      // 旧版のタブが、同じ内容を保存した(水槽は同じ文字列のまま、世代だけが進む)
      localStorage.setItem("jellyfish-election:tank:gen", "1");
      act(() => void window.dispatchEvent(new StorageEvent("storage", { key: "jellyfish-election:tank:gen", newValue: "1" })));
      fireEvent.click(screen.getByRole("button", { name: "ぜんぶ外す" }));
      expect(card("ミズクラゲ")).toHaveAttribute("aria-pressed", "false");
      act(() => void vi.advanceTimersByTime(400));
      expect(saved()).toMatchObject({ gen: 2, picks: {} });
    } finally {
      vi.useRealTimers();
    }
  });

  it("少し待ってからの保存が失敗しても、保存待ちは残り、書けるようになってからページを離れるときに保存する(#112)", () => {
    vi.useFakeTimers();
    const setItem = Storage.prototype.setItem;
    let broken = true;
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key: string, value: string) {
      if (broken) throw new DOMException("full", "QuotaExceededError");
      setItem.call(this, key, value);
    });
    try {
      render(<TankMaker jellyfishes={LIST} />);
      fireEvent.click(card("アカクラゲ"));
      act(() => void vi.advanceTimersByTime(400));
      expect(localStorage.getItem("jellyfish-election:tank")).toBeNull();
      // 書けるようになった。次の編集の前に、ページを離れる
      broken = false;
      act(() => void window.dispatchEvent(new Event("pagehide")));
      const saved = JSON.parse(localStorage.getItem("jellyfish-election:tank") ?? "{}");
      expect(saved.picks?.akakurage).toBe(1);
    } finally {
      spy.mockRestore();
      vi.useRealTimers();
    }
  });

  it("すでに表示している保存の水槽イベントが遅れて届いても、そのあとに押した「ぜんぶ外す」を捨てない(#112)", () => {
    // 開いたときに、もう最新の保存を読み込んでいる。その保存の知らせ(storage イベント)が、あとから届く
    remoteSave(3, { mizukurage: 2 });
    vi.useFakeTimers();
    try {
      render(<TankMaker jellyfishes={LIST} />);
      fireEvent.click(screen.getByRole("button", { name: "ぜんぶ外す" }));
      act(() => void window.dispatchEvent(new StorageEvent("storage", { key: "jellyfish-election:tank" })));
      expect(card("ミズクラゲ")).toHaveAttribute("aria-pressed", "false");
      act(() => void vi.advanceTimersByTime(400));
      expect(saved()).toMatchObject({ gen: 4, picks: {} });
    } finally {
      vi.useRealTimers();
    }
  });

  it("遅れて届いた通知を省くとき、水槽を確かめるあいだに別タブが保存しても、次の保存で衝突に気づく(#112)", () => {
    localStorage.setItem("jellyfish-election:tank", JSON.stringify({ v: 1, picks: { akakurage: 1 }, config: {} }));
    localStorage.setItem("jellyfish-election:tank:gen", "3");
    vi.useFakeTimers();
    const getItem = Storage.prototype.getItem;
    let armed = false;
    const spy = vi.spyOn(Storage.prototype, "getItem").mockImplementation(function (this: Storage, key: string) {
      const value = getItem.call(this, key);
      if (armed && key === "jellyfish-election:tank") {
        // 水槽が表示済みと同じだと確かめた直後に、別タブが保存を終える
        armed = false;
        localStorage.setItem("jellyfish-election:tank", JSON.stringify({ v: 1, picks: { akakurage: 1, mizukurage: 2 }, config: {} }));
        localStorage.setItem("jellyfish-election:tank:gen", "9");
      }
      return value;
    });
    try {
      render(<TankMaker jellyfishes={LIST} />);
      armed = true;
      act(() => void window.dispatchEvent(new StorageEvent("storage", { key: "jellyfish-election:tank" })));
      armed = false;
      fireEvent.click(card("ミズクラゲ"));
      act(() => void vi.advanceTimersByTime(400));
      act(() => void vi.advanceTimersByTime(400));
      // 古い世代のまま保存せず、別タブの2匹の上に、このタブの1匹を重ねる
      const saved = JSON.parse(localStorage.getItem("jellyfish-election:tank") ?? "{}");
      expect(saved.picks.mizukurage).toBe(3);
    } finally {
      spy.mockRestore();
      vi.useRealTimers();
    }
  });

  it("保存が終わった直後に別タブが保存しても、その水槽を表示済みとは見なさず、通知で読み直す(#112)", () => {
    vi.useFakeTimers();
    const setItem = Storage.prototype.setItem;
    let armed = false;
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key: string, value: string) {
      setItem.call(this, key, value);
      if (armed && key === "jellyfish-election:tank") {
        // このタブの保存が終わった直後に、別タブが保存を終える
        armed = false;
        setItem.call(this, "jellyfish-election:tank", JSON.stringify({ v: 1, gen: 99, picks: { akakurage: 4 }, config: {} }));
      }
    });
    try {
      render(<TankMaker jellyfishes={LIST} />);
      armed = true;
      fireEvent.click(card("ミズクラゲ"));
      act(() => void vi.advanceTimersByTime(400));
      // 別タブの保存の通知が届く。表示していない水槽なので、読み直す
      act(() => void window.dispatchEvent(new StorageEvent("storage", { key: "jellyfish-election:tank" })));
      expect(card("アカクラゲ")).toHaveAttribute("aria-pressed", "true");
      fireEvent.click(card("ミズクラゲ"));
      act(() => void vi.advanceTimersByTime(400));
      const saved = JSON.parse(localStorage.getItem("jellyfish-election:tank") ?? "{}");
      expect(saved.picks.akakurage).toBe(4);
    } finally {
      spy.mockRestore();
      vi.useRealTimers();
    }
  });

  it("ページを離れる確定で、やり直しの保存の間にも別タブが保存したら、重ねてやり直す(#112)", () => {
    localStorage.setItem("jellyfish-election:tank", JSON.stringify({ v: 1, picks: { akakurage: 1 }, config: {} }));
    localStorage.setItem("jellyfish-election:tank:gen", "3");
    vi.useFakeTimers();
    const getItem = Storage.prototype.getItem;
    const gens = ["5", "5", "6", "6"];
    let armed = false;
    const spy = vi.spyOn(Storage.prototype, "getItem").mockImplementation(function (this: Storage, key: string) {
      // 離れる確定の中で、世代を読むたびに、別タブの保存が進んでいく(衝突 → 読み直し → また衝突 → 読み直し)
      if (armed && key === "jellyfish-election:tank:gen" && gens.length > 0) return gens.shift() ?? null;
      return getItem.call(this, key);
    });
    try {
      render(<TankMaker jellyfishes={LIST} />);
      fireEvent.click(card("ミズクラゲ"));
      localStorage.setItem("jellyfish-election:tank", JSON.stringify({ v: 1, picks: { akakurage: 4 }, config: {} }));
      armed = true;
      act(() => void window.dispatchEvent(new Event("pagehide")));
      armed = false;
      const saved = JSON.parse(localStorage.getItem("jellyfish-election:tank") ?? "{}");
      expect(saved.picks).toEqual({ akakurage: 4, mizukurage: 1 });
    } finally {
      spy.mockRestore();
      vi.useRealTimers();
    }
  });

  it("読み直した直後、画面に反映される前にページを離れても、やり直した操作を保存する(#112)", () => {
    localStorage.setItem("jellyfish-election:tank", JSON.stringify({ v: 1, picks: { akakurage: 1 }, config: {} }));
    vi.useFakeTimers();
    try {
      render(<TankMaker jellyfishes={LIST} />);
      fireEvent.click(card("ミズクラゲ"));
      act(() => {
        localStorage.setItem("jellyfish-election:tank", JSON.stringify({ v: 1, picks: { akakurage: 1 }, config: { name: "べつのタブ" } }));
        localStorage.setItem("jellyfish-election:tank:gen", "2");
        window.dispatchEvent(new StorageEvent("storage", { key: "jellyfish-election:tank" }));
        // 読み直した状態が画面に反映される(保存のタイマーが張り直される)前に、ページを離れる
        window.dispatchEvent(new Event("pagehide"));
      });
      const saved = JSON.parse(localStorage.getItem("jellyfish-election:tank")!);
      expect(saved.picks).toEqual({ akakurage: 1, mizukurage: 1 });
      expect(saved.config.name).toBe("べつのタブ");
    } finally {
      vi.useRealTimers();
    }
  });

  it("保存できなかった(容量いっぱいなど)ときは、操作の記録を捨てず、あとで保存できたときに衝突があればやり直せる(#112)", () => {
    vi.useFakeTimers();
    const real = Storage.prototype.setItem;
    let fail = true;
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key: string, value: string) {
      if (fail) throw new Error("quota");
      return real.call(this, key, value);
    });
    try {
      render(<TankMaker jellyfishes={LIST} />);
      fireEvent.click(card("ミズクラゲ"));
      act(() => void vi.advanceTimersByTime(400)); // 保存できない
      expect(localStorage.getItem("jellyfish-election:tank")).toBeNull();
      fail = false;
      // そのあいだに別タブが保存した。保存できるようになったあとの操作で、衝突から追いつく
      localStorage.setItem("jellyfish-election:tank", JSON.stringify({ v: 1, picks: { akakurage: 2 }, config: {} }));
      localStorage.setItem("jellyfish-election:tank:gen", "2");
      fireEvent.click(card("カブトクラゲ"));
      act(() => void vi.advanceTimersByTime(400));
      act(() => void vi.advanceTimersByTime(400));
      // 保存できなかった「ミズクラゲ」の追加も、別タブの水槽の上に重なる
      expect(JSON.parse(localStorage.getItem("jellyfish-election:tank")!).picks).toEqual({ akakurage: 2, mizukurage: 1, kabutokurage: 1 });
    } finally {
      spy.mockRestore();
      vi.useRealTimers();
    }
  });

  it("このタブで匹数を足している間に、別のタブが名前を変えても、両方が残る(#112)", () => {
    localStorage.setItem("jellyfish-election:tank", JSON.stringify({ v: 1, picks: { akakurage: 1 }, config: {} }));
    vi.useFakeTimers();
    try {
      render(<TankMaker jellyfishes={LIST} />);
      fireEvent.click(card("ミズクラゲ"));
      act(() => {
        localStorage.setItem("jellyfish-election:tank", JSON.stringify({ v: 1, picks: { akakurage: 1 }, config: { name: "べつのタブ" } }));
        localStorage.setItem("jellyfish-election:tank:gen", "2");
        window.dispatchEvent(new StorageEvent("storage", { key: "jellyfish-election:tank" }));
        vi.advanceTimersByTime(400);
      });
      act(() => void vi.advanceTimersByTime(400));
      const saved = JSON.parse(localStorage.getItem("jellyfish-election:tank")!);
      expect(saved.picks).toEqual({ akakurage: 1, mizukurage: 1 });
      expect(saved.config.name).toBe("べつのタブ");
      expect(saved.gen).toBeGreaterThan(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("このタブで名前を変えている間に、別のタブが匹数を足しても、両方が残る(#112)", () => {
    localStorage.setItem("jellyfish-election:tank", JSON.stringify({ v: 1, picks: { akakurage: 1 }, config: {} }));
    vi.useFakeTimers();
    try {
      render(<TankMaker jellyfishes={LIST} />);
      fireEvent.click(within(screen.getByRole("navigation", { name: "水槽づくりの手順" })).getByRole("button", { name: /水槽をととのえる/ }));
      fireEvent.change(screen.getByLabelText("水槽の名前"), { target: { value: "このタブ" } });
      // storage イベントより先にタイマーが動く順番(保存の衝突)
      act(() => {
        localStorage.setItem("jellyfish-election:tank", JSON.stringify({ v: 1, picks: { akakurage: 1, kabutokurage: 2 }, config: {} }));
        localStorage.setItem("jellyfish-election:tank:gen", "2");
        vi.advanceTimersByTime(400);
      });
      act(() => void vi.advanceTimersByTime(400));
      const saved = JSON.parse(localStorage.getItem("jellyfish-election:tank")!);
      expect(saved.picks).toEqual({ akakurage: 1, kabutokurage: 2 });
      expect(saved.config.name).toBe("このタブ");
    } finally {
      vi.useRealTimers();
    }
  });

  it("図鑑に出ていない種は、操作して保存し直しても消えない", () => {
    localStorage.setItem("jellyfish-election:tank", JSON.stringify({ v: 1, picks: { akakurage: 2, shinshu: 1 }, config: {} }));
    vi.useFakeTimers();
    try {
      render(<TankMaker jellyfishes={LIST} />);
      fireEvent.click(card("ミズクラゲ"));
      act(() => void vi.advanceTimersByTime(400));
      expect(JSON.parse(localStorage.getItem("jellyfish-election:tank")!).picks).toEqual({ akakurage: 2, shinshu: 1, mizukurage: 1 });
    } finally {
      vi.useRealTimers();
    }
  });

  it("「ぜんぶ外す」をしたら、設定と水槽の名前も初期に戻り、次に選んでも古い名前は保存されない", () => {
    localStorage.setItem("jellyfish-election:tank", JSON.stringify({ v: 1, picks: { akakurage: 2 }, config: { shape: "round", name: "ゆらゆら" } }));
    vi.useFakeTimers();
    try {
      render(<TankMaker jellyfishes={LIST} />);
      fireEvent.click(screen.getByRole("button", { name: "ぜんぶ外す" }));
      fireEvent.click(card("ミズクラゲ"));
      act(() => void vi.advanceTimersByTime(400));
      expect(JSON.parse(localStorage.getItem("jellyfish-election:tank")!)).toMatchObject({ picks: { mizukurage: 1 }, config: { name: "", shape: "wide" } });
    } finally {
      vi.useRealTimers();
    }
  });

  it("「ぜんぶ外す」で、図鑑に出ていない種も消える。すぐ選び直しても復活しない", () => {
    localStorage.setItem("jellyfish-election:tank", JSON.stringify({ v: 1, picks: { akakurage: 2, shinshu: 1 }, config: {} }));
    vi.useFakeTimers();
    try {
      render(<TankMaker jellyfishes={LIST} />);
      fireEvent.click(screen.getByRole("button", { name: "ぜんぶ外す" }));
      // 空の状態の保存タイマーが動く前に選び直す(タイマーは取り消される)
      fireEvent.click(card("ミズクラゲ"));
      act(() => void vi.advanceTimersByTime(400));
      expect(JSON.parse(localStorage.getItem("jellyfish-election:tank")!).picks).toEqual({ mizukurage: 1 });
    } finally {
      vi.useRealTimers();
    }
  });

  it("タブを閉じる(pagehide)ときも確定する", () => {
    vi.useFakeTimers();
    try {
      render(<TankMaker jellyfishes={LIST} />);
      fireEvent.click(card("ミズクラゲ"));
      window.dispatchEvent(new Event("pagehide"));
      expect(JSON.parse(localStorage.getItem("jellyfish-election:tank")!)).toMatchObject({ picks: { mizukurage: 1 } });
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("TankMaker の slug が Object.prototype のキーと同じとき", () => {
  it("constructor という slug のクラゲは、選ぶまでトレーにも匹数にも出ない", () => {
    render(<TankMaker jellyfishes={[J("constructor", "コンストラクタクラゲ", "鉢虫綱"), ...LIST]} />);
    expect(screen.getByText("一覧のクラゲをタップすると、ここに入ります。")).toBeInTheDocument();
    expect(card("コンストラクタクラゲ")).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByRole("button", { name: "コンストラクタクラゲを1匹へらす" })).toBeNull();
    fireEvent.click(card("コンストラクタクラゲ"));
    expect(screen.getByText("×1")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "コンストラクタクラゲを1匹へらす" })).toBeInTheDocument();
    fireEvent.click(card("コンストラクタクラゲ"));
    expect(screen.queryByRole("button", { name: "コンストラクタクラゲを1匹へらす" })).toBeNull();
    expect(screen.queryByText("×1")).toBeNull();
  });
});

describe("TankMaker のフォーカスと通知", () => {
  const nav = () => screen.getByRole("navigation", { name: "水槽づくりの手順" });

  it("トレーで最後の1匹を外すと、フォーカスは一覧の同じクラゲのカードへ移る", () => {
    render(<TankMaker jellyfishes={LIST} />);
    fireEvent.click(card("ミズクラゲ"));
    const minus = screen.getByRole("button", { name: "ミズクラゲを1匹へらす" });
    minus.focus();
    fireEvent.click(minus);
    expect(screen.queryByRole("button", { name: "ミズクラゲを1匹へらす" })).toBeNull();
    expect(card("ミズクラゲ")).toHaveFocus();
  });

  it("2匹から1匹へ減らすときは、押したボタンのまま", () => {
    render(<TankMaker jellyfishes={LIST} />);
    fireEvent.click(card("ミズクラゲ"));
    fireEvent.click(screen.getByRole("button", { name: "ミズクラゲを1匹ふやす" }));
    const minus = screen.getByRole("button", { name: "ミズクラゲを1匹へらす" });
    minus.focus();
    fireEvent.click(minus);
    expect(minus).toHaveFocus();
  });

  it("保存の種がすべて図鑑になくても、「ぜんぶ外す」で空にできる", () => {
    vi.useFakeTimers();
    try {
      localStorage.setItem("jellyfish-election:tank", JSON.stringify({ v: 1, picks: { gone: 2 }, config: { name: "ゆらゆら" } }));
      render(<TankMaker jellyfishes={LIST} />);
      const clear = screen.getByRole("button", { name: "ぜんぶ外す" });
      expect(clear).toBeEnabled();
      fireEvent.click(clear);
      act(() => void vi.advanceTimersByTime(400));
      expect(saved()).toMatchObject({ v: 1, picks: {} });
      expect(screen.getByRole("button", { name: "ぜんぶ外す" })).toBeDisabled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("最後の1匹を外しても名前と設定は残り、「ぜんぶ外す」で初期に戻せる", () => {
    render(<TankMaker jellyfishes={LIST} />);
    const nav = screen.getByRole("navigation", { name: "水槽づくりの手順" });
    fireEvent.click(card("ミズクラゲ"));
    fireEvent.click(within(nav).getByRole("button", { name: /水槽をととのえる/ }));
    fireEvent.change(screen.getByLabelText("水槽の名前"), { target: { value: "ゆらゆら" } });
    fireEvent.click(within(nav).getByRole("button", { name: /クラゲをえらぶ/ }));
    fireEvent.click(card("ミズクラゲ"));
    // 0 匹でも、名前が残っているあいだは押せる
    const clear = screen.getByRole("button", { name: "ぜんぶ外す" });
    expect(clear).toBeEnabled();
    fireEvent.click(clear);
    expect(screen.getByRole("button", { name: "ぜんぶ外す" })).toBeDisabled();
    // 選び直すと、名前は初期に戻っている
    fireEvent.click(card("ミズクラゲ"));
    fireEvent.click(within(nav).getByRole("button", { name: /水槽をととのえる/ }));
    expect(screen.getByLabelText("水槽の名前")).toHaveValue("");
  });

  it("名前も設定も初期のままで 0 匹なら、「ぜんぶ外す」は押せない", () => {
    render(<TankMaker jellyfishes={LIST} />);
    expect(screen.getByRole("button", { name: "ぜんぶ外す" })).toBeDisabled();
  });

  it("「ぜんぶ外す」を押すと、フォーカスはトレーの見出しへ移る", () => {
    render(<TankMaker jellyfishes={LIST} />);
    fireEvent.click(card("ミズクラゲ"));
    const clear = screen.getByRole("button", { name: "ぜんぶ外す" });
    clear.focus();
    fireEvent.click(clear);
    expect(screen.getByRole("heading", { name: "えらんだクラゲ" })).toHaveFocus();
  });

  it("合計の匹数は、変わったことを通知する領域(status)に入っている", () => {
    render(<TankMaker jellyfishes={LIST} />);
    fireEvent.click(card("ミズクラゲ"));
    expect(screen.getByRole("status")).toHaveTextContent("1 / 12 匹");
    fireEvent.click(screen.getByRole("button", { name: "ミズクラゲを1匹ふやす" }));
    expect(screen.getByRole("status")).toHaveTextContent("2 / 12 匹");
  });

  it("画面の下の固定バー(狭い幅で表示)。0 匹は押せず、匹数を示し、押すと手順 2 へ進む", () => {
    const { container } = render(<TankMaker jellyfishes={LIST} />);
    const bar = container.querySelector<HTMLElement>(".tk-bar")!;
    const next = within(bar).getByRole("button", { name: "つぎへ:水槽をととのえる" });
    expect(next).toBeDisabled();
    expect(bar).toHaveTextContent("クラゲをえらんでね");
    fireEvent.click(card("ミズクラゲ"));
    fireEvent.click(card("アカクラゲ"));
    expect(bar).toHaveTextContent("2 / 12 匹");
    expect(next).toBeEnabled();
    fireEvent.click(next);
    expect(within(nav()).getByRole("button", { name: /水槽をととのえる/ })).toHaveAttribute("aria-current", "step");
  });

  it("手順を切り替えると、フォーカスは手順の表示(いまの手順)へ移る", () => {
    render(<TankMaker jellyfishes={LIST} />);
    fireEvent.click(card("ミズクラゲ"));
    const side = screen.getByRole("complementary", { name: "えらんだクラゲ" });
    fireEvent.click(within(side).getByRole("button", { name: "水槽をととのえる" }));
    expect(within(nav()).getByRole("button", { name: /水槽をととのえる/ })).toHaveFocus();
  });
});

describe("TankMaker 水槽のシェア(#101)", () => {
  const watch = () => {
    fireEvent.click(card("ミズクラゲ"));
    fireEvent.click(within(screen.getByRole("navigation", { name: "水槽づくりの手順" })).getByRole("button", { name: /ながめる/ }));
  };

  it("「ながめる」に、水槽の中身を入れた共有リンクを出す(世代は入れない)", () => {
    render(<TankMaker jellyfishes={LIST} shareBase="https://example.test" />);
    watch();
    const x = new URL(screen.getByRole("link", { name: /Xで共有/ }).getAttribute("href") ?? "");
    const url = new URL(x.searchParams.get("url") ?? "");
    expect(url.origin + url.pathname).toBe("https://example.test/tank");
    expect(url.searchParams.get("t")).toMatch(/^2\.\d+\.[0-9a-z]+$/);
    expect(screen.getByRole("button", { name: /リンクをコピー/ })).toBeInTheDocument();
  });

  it("shareBase がなければ、共有を出さない", () => {
    render(<TankMaker jellyfishes={LIST} />);
    watch();
    expect(screen.queryByRole("link", { name: /Xで共有/ })).toBeNull();
  });
});

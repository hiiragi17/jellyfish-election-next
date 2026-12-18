import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import type { TankJellyfish } from "@/lib/tank/page-data";
import { TankMaker } from "./TankMaker";

const LIST: TankJellyfish[] = [
  { id: 1, slug: "mizukurage", name: "ミズクラゲ", summary: "身近", taxClass: "鉢虫綱", scientificName: null },
  { id: 2, slug: "akakurage", name: "アカクラゲ", summary: "しま", taxClass: "鉢虫綱", scientificName: null },
];

function openSetup() {
  const { container } = render(<TankMaker jellyfishes={LIST} />);
  fireEvent.click(within(screen.getByRole("region", { name: "クラゲの一覧" })).getByRole("button", { name: /ミズクラゲ/ }));
  fireEvent.click(within(screen.getByRole("complementary", { name: "えらんだクラゲ" })).getByRole("button", { name: "水槽をととのえる" }));
  return container;
}
const tank = (c: HTMLElement) => c.querySelector(".tk-tank") as HTMLElement;
const settings = () => within(screen.getByRole("complementary", { name: "水槽の設定" }));

// 保存(#96)が次のテストに残らないようにする
beforeEach(() => localStorage.clear());

describe("手順2「水槽をととのえる」", () => {
  it("水槽のプレビューと設定が出る。名前の入力欄に label がある", () => {
    const c = openSetup();
    expect(tank(c)).toHaveClass("tk-wide");
    expect(screen.getByLabelText("水槽の名前")).toHaveAttribute("maxlength", "20");
    expect(screen.getByRole("group", { name: "水の色" })).toBeInTheDocument();
  });

  it("形を変えると、プレビューのクラスが変わる", () => {
    const c = openSetup();
    fireEvent.click(settings().getByRole("button", { name: "まるい水槽" }));
    expect(settings().getByRole("button", { name: "まるい水槽" })).toHaveAttribute("aria-pressed", "true");
    expect(tank(c)).toHaveClass("tk-round");
    expect(tank(c)).not.toHaveClass("tk-wide");
    fireEvent.click(settings().getByRole("button", { name: "たて長の水槽" }));
    expect(tank(c)).toHaveClass("tk-tall");
  });

  it("水の色を変えると、プレビューの background が変わる", () => {
    const c = openSetup();
    const before = tank(c).style.background;
    fireEvent.click(settings().getByRole("button", { name: "夕やけ" }));
    expect(tank(c).style.background).not.toBe(before);
    expect(tank(c).style.background).toContain("rgb(245, 154, 122)");
  });

  it("飾りのオン/オフがプレビューに出る", () => {
    const c = openSetup();
    expect(c.querySelector(".tk-coral")).toBeNull();
    fireEvent.click(settings().getByRole("button", { name: "サンゴ" }));
    expect(c.querySelector(".tk-coral")).not.toBeNull();
    expect(settings().getByRole("button", { name: "光の筋" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(settings().getByRole("button", { name: "光の筋" }));
    expect(c.querySelector(".tk-rays")).toBeNull();
    fireEvent.click(settings().getByRole("button", { name: "エアストーン" }));
    expect(c.querySelector(".tk-stone")).not.toBeNull();
  });

  it("泡は、なし/すこし/たくさんで数が変わる", () => {
    const c = openSetup();
    const n = () => c.querySelectorAll(".tk-bub").length;
    expect(n()).toBe(9);
    fireEvent.click(settings().getByRole("button", { name: "たくさん" }));
    expect(n()).toBe(22);
    fireEvent.click(settings().getByRole("button", { name: "なし" }));
    expect(n()).toBe(0);
  });

  it("名前は「ながめる」の札になる。長さは20文字まで", () => {
    openSetup();
    const input = screen.getByLabelText("水槽の名前");
    fireEvent.change(input, { target: { value: "ゆらゆら水槽" } });
    fireEvent.click(screen.getByRole("button", { name: "この水槽をながめる" }));
    expect(screen.getByText("ゆらゆら水槽")).toBeInTheDocument();
  });

  it("名前欄に、いまの文字数を出す。上限では、文でも伝える。入力欄の説明にもなる", () => {
    openSetup();
    const input = screen.getByLabelText("水槽の名前");
    expect(screen.getByText("いま 0 / 20 文字")).toBeInTheDocument();
    fireEvent.change(input, { target: { value: "ゆらゆら水槽" } });
    expect(screen.getByText("いま 6 / 20 文字")).toBeInTheDocument();
    fireEvent.change(input, { target: { value: "あ".repeat(20) } });
    expect(screen.getByText("20文字です(これ以上は入りません)")).toBeInTheDocument();
    // 補足と文字数が、入力欄の説明として結ばれている
    expect(input).toHaveAccessibleDescription(/20文字まで.*20文字です/);
    // 入力のたびに読み上げない(live 領域にしない)
    expect(screen.getByText("20文字です(これ以上は入りません)")).not.toHaveAttribute("aria-live");
  });

  it("「クラゲをえらびなおす」で手順1に戻り、選択は残る", () => {
    openSetup();
    fireEvent.click(screen.getByRole("button", { name: "クラゲをえらびなおす" }));
    expect(within(screen.getByRole("region", { name: "クラゲの一覧" })).getByRole("button", { name: /ミズクラゲ/ })).toHaveAttribute("aria-pressed", "true");
  });
});

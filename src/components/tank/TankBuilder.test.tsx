import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { TankJellyfish } from "@/lib/tank/page-data";
import { TankBuilder } from "./TankBuilder";

const LIST: TankJellyfish[] = [
  { slug: "mizukurage", name: "ミズクラゲ", summary: "", taxClass: "鉢虫綱" },
  { slug: "akakurage", name: "アカクラゲ", summary: "", taxClass: "鉢虫綱" },
  { slug: "kabutokurage", name: "カブトクラゲ", summary: "", taxClass: "有触手綱" },
  { slug: "andonkurage", name: "アンドンクラゲ", summary: "", taxClass: "箱虫綱" },
];
const card = (name: string) => within(screen.getByRole("region", { name: "クラゲの一覧" })).getByRole("button", { name: new RegExp(name) });
const tray = () => screen.getByRole("complementary", { name: "えらんだクラゲ" });

describe("TankBuilder(手順1: クラゲをえらぶ)", () => {
  it("最初は 0 匹で、手順 2・3 と「水槽をととのえる」は押せない", () => {
    render(<TankBuilder jellyfishes={LIST} />);
    expect(within(tray()).getByText("一覧のクラゲをタップすると、ここに入ります。")).toBeInTheDocument();
    expect(within(tray()).getByRole("button", { name: "水槽をととのえる" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "2水槽をととのえる" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "3ながめる" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "ぜんぶ外す" })).toBeDisabled();
  });

  it("カードを押すと入り、もう一度押すと 1 匹へる", () => {
    render(<TankBuilder jellyfishes={LIST} />);
    fireEvent.click(card("ミズクラゲ"));
    expect(card("ミズクラゲ")).toHaveAttribute("aria-pressed", "true");
    expect(within(tray()).getByText("ミズクラゲ")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "ミズクラゲを1匹ふやす" }));
    expect(within(tray()).getByText("2", { selector: ".tk-tray-count" })).toBeInTheDocument();
    fireEvent.click(card("ミズクラゲ"));
    expect(within(tray()).getByText("1", { selector: ".tk-tray-count" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "ミズクラゲを1匹へらす" }));
    expect(within(tray()).queryByText("ミズクラゲ")).toBeNull();
  });

  it("同じ種は5匹で「ふやす」が押せなくなる", () => {
    render(<TankBuilder jellyfishes={LIST} />);
    fireEvent.click(card("ミズクラゲ"));
    const plus = screen.getByRole("button", { name: "ミズクラゲを1匹ふやす" });
    for (let i = 0; i < 4; i++) fireEvent.click(plus);
    expect(within(tray()).getByText("5", { selector: ".tk-tray-count" })).toBeInTheDocument();
    expect(plus).toBeDisabled();
  });

  it("合計12匹で「いっぱい」が出て、ほかのクラゲもふやせない", () => {
    render(<TankBuilder jellyfishes={LIST} />);
    for (const n of ["ミズクラゲ", "アカクラゲ", "カブトクラゲ"]) fireEvent.click(card(n));
    for (const n of ["ミズクラゲ", "アカクラゲ"]) {
      const plus = screen.getByRole("button", { name: `${n}を1匹ふやす` });
      for (let i = 0; i < 4; i++) fireEvent.click(plus);
    }
    fireEvent.click(screen.getByRole("button", { name: "カブトクラゲを1匹ふやす" }));
    fireEvent.click(screen.getByRole("button", { name: "カブトクラゲを1匹ふやす" }));
    expect(screen.getByText("水槽がいっぱいになりました。")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "カブトクラゲを1匹ふやす" })).toBeDisabled();
    fireEvent.click(card("アンドンクラゲ"));
    expect(within(tray()).queryByText("アンドンクラゲ")).toBeNull();
  });

  it("種類でしぼりこめて、件数が出る。「ぜんぶ外す」で空になる", () => {
    render(<TankBuilder jellyfishes={LIST} />);
    expect(screen.getByRole("button", { name: /^鉢クラゲ2$/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^クシクラゲ1$/ }));
    expect(screen.queryByText("ミズクラゲ")).toBeNull();
    expect(screen.getByText("カブトクラゲ")).toBeInTheDocument();
    fireEvent.click(card("カブトクラゲ"));
    fireEvent.click(screen.getByRole("button", { name: "ぜんぶ外す" }));
    expect(within(tray()).getByText("一覧のクラゲをタップすると、ここに入ります。")).toBeInTheDocument();
  });
});

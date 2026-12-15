import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_CONFIG, type TankConfig } from "@/lib/tank/config";
import { TANK_SPECIES } from "@/lib/tank/species";
import { Tank } from "./Tank";

const ORDER = Object.keys(TANK_SPECIES);
const NAMES = {
  mizukurage: "ミズクラゲ",
  akakurage: "アカクラゲ",
  sakasakurage: "サカサクラゲ",
};
const PICKS = { mizukurage: 2, akakurage: 1, sakasakurage: 1 };
const cfg = (patch: Partial<TankConfig> = {}): TankConfig => ({
  ...DEFAULT_CONFIG,
  ...patch,
});
const view = (config: TankConfig, extra = {}) =>
  render(
    <Tank
      config={config}
      picks={PICKS}
      order={ORDER}
      names={NAMES}
      {...extra}
    />,
  );

describe("Tank", () => {
  it.each(["wide", "round", "tall"] as const)(
    "%s の形の class が付く",
    (shape) => {
      const { container } = view(cfg({ shape }));
      expect(container.firstElementChild).toHaveClass("tk-tank", `tk-${shape}`);
    },
  );

  it("水の色が背景になる", () => {
    const { container } = view(cfg({ water: "sunset" }));
    expect(
      (container.firstElementChild as HTMLElement).style.background,
    ).toContain("rgb(245, 154, 122)");
  });

  it("クラゲは匹数ぶん描く。ボタンにすると、名前つきで押せる", () => {
    const onFishClick = vi.fn();
    view(cfg(), { onFishClick });
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(4);
    fireEvent.click(
      screen.getAllByRole("button", { name: "ミズクラゲの紹介を見る" })[0],
    );
    expect(onFishClick).toHaveBeenCalledWith("mizukurage");
  });

  it("押せないときは、ボタンにせず画像として名前を読み上げる", () => {
    view(cfg());
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(screen.getAllByRole("img", { name: "ミズクラゲ" })).toHaveLength(2);
  });

  it("名前の表示は設定どおり", () => {
    const { container, rerender } = view(cfg({ showNames: false }));
    expect(container.querySelector(".tk-name")).toBeNull();
    rerender(
      <Tank
        config={cfg({ showNames: true })}
        picks={PICKS}
        order={ORDER}
        names={NAMES}
      />,
    );
    expect(container.querySelectorAll(".tk-name")).toHaveLength(4);
  });

  it("飾りは設定でそろい、すべて読み上げない", () => {
    const { container } = view(
      cfg({
        rays: true,
        sand: true,
        weed: true,
        coral: true,
        snow: true,
        airStone: true,
      }),
    );
    for (const sel of [
      ".tk-rays",
      ".tk-sand",
      ".tk-weed",
      ".tk-coral",
      ".tk-snow",
      ".tk-stone",
      ".tk-bub",
    ]) {
      const els = container.querySelectorAll(sel);
      expect(els.length, sel).toBeGreaterThan(0);
      els.forEach((el) =>
        expect(el.closest("[aria-hidden='true']"), sel).not.toBeNull(),
      );
    }
    const off = view(
      cfg({
        rays: false,
        sand: false,
        weed: false,
        coral: false,
        snow: false,
        bubbles: "none",
      }),
    );
    expect(
      off.container.querySelector(
        ".tk-rays,.tk-sand,.tk-weed,.tk-coral,.tk-snow,.tk-bub",
      ),
    ).toBeNull();
  });

  it("クラゲがいなければ空の表示、名札と子要素を出せる", () => {
    render(
      <Tank
        config={cfg()}
        picks={{}}
        order={ORDER}
        names={NAMES}
        plate="ぼくの水槽"
      >
        <p>重ねた部品</p>
      </Tank>,
    );
    expect(screen.getByText("まだクラゲがいません")).toBeInTheDocument();
    expect(screen.getByText("ぼくの水槽")).toHaveClass("tk-plate");
    expect(screen.getByText("重ねた部品")).toBeInTheDocument();
  });
});

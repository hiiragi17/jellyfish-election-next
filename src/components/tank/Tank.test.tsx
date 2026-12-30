import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_TANK_CONFIG, WATER_INFO, WINTER_PRESET } from "@/lib/tank/config";
import { Tank } from "./Tank";

const names = { mizukurage: "ミズクラゲ", akakurage: "アカクラゲ", sakasakurage: "サカサクラゲ" };
const order = ["akakurage", "sakasakurage", "mizukurage"];
const picks = { mizukurage: 2, akakurage: 1 };

describe("Tank", () => {
  it("形のクラスと水の色が付く", () => {
    const { container } = render(<Tank picks={picks} order={order} names={names} config={{ ...DEFAULT_TANK_CONFIG, shape: "round", water: "night" }} />);
    const tank = container.firstElementChild as HTMLElement;
    expect(tank).toHaveClass("tk-tank", "tk-round");
    expect(tank.style.background).toContain("linear-gradient");
    expect(WATER_INFO.night.background).toContain("#14275a");
  });

  it("選んだ匹数ぶんクラゲを描く。ボタンの名前は「◯◯の紹介を見る」", () => {
    const onSelect = vi.fn();
    render(<Tank picks={picks} order={order} names={names} config={DEFAULT_TANK_CONFIG} onSelectFish={onSelect} />);
    expect(screen.getAllByRole("button", { name: "ミズクラゲの紹介を見る" })).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "アカクラゲの紹介を見る" }));
    expect(onSelect).toHaveBeenCalledWith("akakurage", expect.any(HTMLElement));
  });

  it("砂があるときは、サンゴを砂の上に立たせ、砂・岩より後ろに書いて前に出す", () => {
    const withSand = { ...DEFAULT_TANK_CONFIG, coral: true, sand: true };
    const { container, rerender } = render(<Tank picks={picks} order={order} names={names} config={withSand} />);
    const coral = container.querySelector(".tk-coral") as SVGElement;
    expect(coral.style.bottom).toBe("9%");
    expect(container.querySelector(".tk-sand")!.compareDocumentPosition(coral) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    rerender(<Tank picks={picks} order={order} names={names} config={{ ...withSand, sand: false }} />);
    expect((container.querySelector(".tk-coral") as SVGElement).style.bottom).toBe("");
  });

  it("onSelectFish がなければ、ボタンにしない", () => {
    render(<Tank picks={picks} order={order} names={names} config={DEFAULT_TANK_CONFIG} />);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("0 匹のときは空の表示", () => {
    render(<Tank picks={{}} order={order} names={names} config={DEFAULT_TANK_CONFIG} />);
    expect(screen.getByText("まだクラゲがいません")).toBeInTheDocument();
  });

  it("クラゲの名前札は設定で出し分ける", () => {
    const { container, rerender } = render(<Tank picks={picks} order={order} names={names} config={DEFAULT_TANK_CONFIG} />);
    expect(container.querySelectorAll(".tk-name")).toHaveLength(0);
    rerender(<Tank picks={picks} order={order} names={names} config={{ ...DEFAULT_TANK_CONFIG, showNames: true }} />);
    expect(container.querySelectorAll(".tk-name")).toHaveLength(3);
  });

  it("飾りのオン/オフが DOM に出る。装飾は aria-hidden", () => {
    const off = { ...DEFAULT_TANK_CONFIG, rays: false, sand: false, weed: false, bubbles: "none" as const };
    const a = render(<Tank picks={picks} order={order} names={names} config={off} />).container;
    for (const c of [".tk-rays", ".tk-sand", ".tk-weed", ".tk-bub", ".tk-coral", ".tk-snow", ".tk-stone"]) expect(a.querySelector(c), c).toBeNull();
    const on = { ...DEFAULT_TANK_CONFIG, coral: true, snow: true, airStone: true, bubbles: "many" as const };
    const b = render(<Tank picks={picks} order={order} names={names} config={on} />).container;
    for (const c of [".tk-rays", ".tk-sand", ".tk-weed", ".tk-bub", ".tk-coral", ".tk-snow", ".tk-stone", ".tk-glass"]) {
      expect(b.querySelector(c)!.closest("[aria-hidden=true]"), c).not.toBeNull();
    }
  });

  it("泳ぐクラゲと、底・水面のクラゲでアニメーションのクラスが違う", () => {
    const { container } = render(<Tank picks={{ mizukurage: 1, sakasakurage: 1 }} order={order} names={names} config={DEFAULT_TANK_CONFIG} />);
    expect(container.querySelector('[data-slug="mizukurage"]')).toHaveClass("kg-swim");
    expect(container.querySelector('[data-slug="sakasakurage"]')).toHaveClass("kg-stay");
  });
});

describe("Tank: 見えないあいだは止める", () => {
  it("タブが裏になると tk-paused が付き、戻ると外れる", () => {
    const { container } = render(<Tank picks={picks} order={order} names={names} config={DEFAULT_TANK_CONFIG} />);
    const tank = container.firstElementChild!;
    expect(tank).not.toHaveClass("tk-paused");
    const set = (v: DocumentVisibilityState) => {
      Object.defineProperty(document, "visibilityState", { configurable: true, get: () => v });
      act(() => void document.dispatchEvent(new Event("visibilitychange")));
    };
    set("hidden");
    expect(tank).toHaveClass("tk-paused");
    set("visible");
    expect(tank).not.toHaveClass("tk-paused");
  });

  it("タブが裏のまま表示されても、最初から tk-paused が付く", () => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    try {
      const { container } = render(<Tank picks={picks} order={order} names={names} config={DEFAULT_TANK_CONFIG} />);
      expect(container.firstElementChild).toHaveClass("tk-paused");
    } finally {
      Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" });
    }
  });
});

describe("冬の水槽", () => {
  it("オーロラと雪は、選んだときだけ、飾りとして出る", () => {
    const { container, rerender } = render(<Tank picks={picks} order={order} names={names} config={DEFAULT_TANK_CONFIG} />);
    expect(container.querySelector(".tk-aurora, .tk-flake, .tk-drift, .tk-snowman")).toBeNull();
    rerender(<Tank picks={picks} order={order} names={names} config={{ ...DEFAULT_TANK_CONFIG, ...WINTER_PRESET }} />);
    expect(container.querySelector(".tk-aurora")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelectorAll(".tk-flake").length).toBeGreaterThan(0);
    expect(container.querySelector(".tk-drift")).not.toBeNull();
    expect(container.querySelector(".tk-snowman")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector(".tk-weed")).toBeNull();
  });
});

import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Ambient } from "./Ambient";
import { Bubbles } from "./Bubbles";
import { DriftingJellyfish } from "./DriftingJellyfish";
import { seededRandom } from "./random";

describe("seededRandom", () => {
  it("同じ種なら同じ並びになる(サーバーとブラウザでずれない)", () => {
    const a = seededRandom(7);
    const b = seededRandom(7);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
  it("0以上1未満", () => {
    const r = seededRandom(1);
    for (let i = 0; i < 1000; i++) {
      const v = r();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe("Bubbles", () => {
  it("指定した数の泡を、読み上げない領域に描く", () => {
    const { container } = render(<Bubbles count={5} />);
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelectorAll(".bub")).toHaveLength(5);
  });
  it("泡の大きさに単位(px)が付く(単位がないと無視されて、泡が点になる)", () => {
    const { container } = render(<Bubbles count={6} />);
    for (const bub of container.querySelectorAll<HTMLElement>(".bub")) {
      expect(bub.style.width).toMatch(/^\d+(\.\d+)?px$/);
      expect(bub.style.height).toBe(bub.style.width);
      expect(parseFloat(bub.style.width)).toBeGreaterThanOrEqual(6);
      expect(parseFloat(bub.style.width)).toBeLessThanOrEqual(22);
    }
  });
  it("同じ種なら同じ配置(描画のたびに変わらない)", () => {
    const a = render(<Bubbles count={8} seed={3} />).container.innerHTML;
    const b = render(<Bubbles count={8} seed={3} />).container.innerHTML;
    expect(a).toBe(b);
  });
});

describe("DriftingJellyfish", () => {
  it("指定した数の小さなクラゲを、読み上げない領域に描く", () => {
    const { container } = render(<DriftingJellyfish count={6} />);
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelectorAll(".far")).toHaveLength(6);
  });
  it("左向きと右向きが混ざる", () => {
    const { container } = render(<DriftingJellyfish count={6} />);
    expect(container.querySelectorAll(".far-left")).toHaveLength(3);
  });
  it("同じ種なら同じ配置", () => {
    const a = render(<DriftingJellyfish count={6} seed={2} />).container.innerHTML;
    const b = render(<DriftingJellyfish count={6} seed={2} />).container.innerHTML;
    expect(a).toBe(b);
  });
});

describe("Ambient", () => {
  it("泡と小さなクラゲの両方を出す", () => {
    const { container } = render(<Ambient />);
    expect(container.querySelector(".bubbles")).not.toBeNull();
    expect(container.querySelector(".drift")).not.toBeNull();
  });
});

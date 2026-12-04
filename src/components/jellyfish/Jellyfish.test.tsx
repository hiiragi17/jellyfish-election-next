import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Jellyfish } from "./Jellyfish";

describe("Jellyfish", () => {
  it("名前(label)がなければ飾りとして読み上げない", () => {
    const { container } = render(<Jellyfish />);
    const svg = container.querySelector("svg")!;
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).not.toHaveAttribute("role");
  });

  it("名前(label)があれば画像として読み上げる", () => {
    render(<Jellyfish label="ミズクラゲ" />);
    const img = screen.getByRole("img", { name: "ミズクラゲ" });
    expect(img).not.toHaveAttribute("aria-hidden");
  });

  it.each([2, 3, 5] as const)("触手を %i 本描く", (n) => {
    const { container } = render(<Jellyfish tentacles={n} />);
    expect(container.querySelectorAll(".t")).toHaveLength(n);
  });

  it("顔は既定で描き、face={false} で消せる", () => {
    const { container, rerender } = render(<Jellyfish />);
    expect(container.querySelectorAll(".eye")).toHaveLength(2);
    expect(container.querySelector(".blush")).toBeNull();
    rerender(<Jellyfish blush />);
    expect(container.querySelectorAll(".blush")).toHaveLength(2);
    rerender(<Jellyfish face={false} />);
    expect(container.querySelector(".eye")).toBeNull();
  });

  it("色と幅を指定できる(高さは縦横比 200:280)", () => {
    const { container } = render(<Jellyfish color="#7ee8e0" width={100} />);
    const svg = container.querySelector("svg")!;
    expect(svg.style.getPropertyValue("--c")).toBe("#7ee8e0");
    expect(svg.style.width).toBe("100px");
    expect(svg.style.height).toBe("140px");
  });

  it("animate={false} で動きを止める", () => {
    const { container } = render(<Jellyfish animate={false} />);
    expect(container.querySelector("svg")).toHaveClass("jf-still");
  });

  it("delay は触手のアニメーション遅延にも反映される", () => {
    const { container } = render(<Jellyfish delay={2} />);
    const svg = container.querySelector("svg")!;
    expect(svg.style.getPropertyValue("--delay")).toBe("2s");
    container.querySelectorAll<SVGGElement>("g.t").forEach((g) => {
      expect(g.style.animationDelay).toContain("var(--delay");
    });
  });
});

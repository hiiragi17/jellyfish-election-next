import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { KURAGE_SHAPES } from "@/lib/tank/species";
import { Kurage } from "./Kurage";

describe("Kurage", () => {
  it.each(KURAGE_SHAPES)("%s の形を、飾りの SVG(aria-hidden)として描く", (shape) => {
    const { container } = render(<Kurage shape={shape} color="#ff9ecb" />);
    const svg = container.querySelector("svg")!;
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveClass("kg");
    expect(svg.getAttribute("style")).toContain("--c: #ff9ecb");
  });

  it("still で動かさないクラスが付く", () => {
    const { container } = render(<Kurage shape="moon" color="#fff" still />);
    expect(container.querySelector("svg")).toHaveClass("kg", "kg-still");
  });

  it("飾り(deco)の on/off が opacity に出る", () => {
    const on = render(<Kurage shape="nettle" color="#fff" deco="stripes" />).container;
    expect(on.querySelector("path.dark")).toHaveAttribute("opacity", "1");
    const off = render(<Kurage shape="nettle" color="#fff" />).container;
    expect(off.querySelector("path.dark")).toHaveAttribute("opacity", "0");
  });

  it("縁の色 deco を、ふちの線に反映する", () => {
    const { container } = render(<Kurage shape="root" color="#fff" deco="rim-violet" />);
    const rim = container.querySelector('path[stroke="#6d4fd0"]');
    expect(rim).toHaveAttribute("opacity", "1");
  });

  describe("staticArt(OGP 画像用の静止の絵)", () => {
    it.each(KURAGE_SHAPES)("%s: CSS のクラス・変数・アニメーションに頼らず、色を直接書く", (shape) => {
      const { container } = render(<Kurage shape={shape} color="#ff9ecb" deco="stripes spots mane many hair glow lobes horns rim-brown" staticArt width={200} />);
      const svg = container.querySelector("svg")!;
      expect(svg).toHaveAttribute("aria-hidden", "true");
      expect(svg).toHaveAttribute("width", "200");
      expect(svg).toHaveAttribute("height", "280");
      expect(svg).not.toHaveAttribute("style");
      expect(container.querySelector("[class]")).toBeNull();
      expect(container.querySelector("[style]")).toBeNull();
      expect(container.innerHTML).not.toContain("var(--c)");
      expect(container.innerHTML).toContain("#ff9ecb");
    });

    it("傘の色・線の太さは、画面用の .kg .bell と同じ値", () => {
      const { container } = render(<Kurage shape="root" color="#123456" staticArt width={100} />);
      const bell = container.querySelector('path[fill="#123456"][fill-opacity="0.82"]');
      expect(bell).toHaveAttribute("stroke-width", "2");
    });
  });
});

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
});

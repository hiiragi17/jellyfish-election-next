import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Kurage, type KurageShape } from "./Kurage";

const SHAPES: KurageShape[] = [
  "nettle",
  "moon",
  "root",
  "upside",
  "box",
  "hydro",
  "comb",
  "belt",
  "float",
  "disc",
  "stalked",
];

describe("Kurage", () => {
  it.each(SHAPES)("%s は装飾として描く(読み上げない)", (shape) => {
    const { container } = render(<Kurage shape={shape} color="#ff9ecb" />);
    const svg = container.querySelector("svg")!;
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg.style.getPropertyValue("--c")).toBe("#ff9ecb");
    expect(svg.querySelectorAll("path,circle,ellipse").length).toBeGreaterThan(
      0,
    );
  });

  it("still で動かさない", () => {
    const { container, rerender } = render(
      <Kurage shape="moon" color="#fff" />,
    );
    expect(container.querySelector("svg")).not.toHaveClass("kg-still");
    rerender(<Kurage shape="moon" color="#fff" still />);
    expect(container.querySelector("svg")).toHaveClass("kg-still");
  });

  it("飾りで出る部品が変わる", () => {
    const { container, rerender } = render(
      <Kurage shape="nettle" color="#fff" />,
    );
    const op = (sel: string) =>
      container.querySelector(sel)?.getAttribute("opacity");
    expect(op(".dark")).toBe("0");
    rerender(<Kurage shape="nettle" color="#fff" deco="stripes" />);
    expect(op(".dark")).toBe("1");
  });
});

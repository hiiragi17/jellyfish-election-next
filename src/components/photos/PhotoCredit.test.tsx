import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PHOTOS } from "@/lib/photos/photos";
import { PhotoCredit } from "./PhotoCredit";

describe("PhotoCredit", () => {
  it("縮小だけの写真は「縮小して使用」と書く", () => {
    const photo = PHOTOS.find((p) => !p.credit.edit)!;
    const { container } = render(<PhotoCredit file={photo.file} />);
    expect(container).toHaveTextContent("(縮小して使用)");
  });

  it("切り抜きや余白を足した写真は、その加工も書く(#72)", () => {
    const { container } = render(<PhotoCredit file="mizukurage.webp" />);
    expect(container).toHaveTextContent("Hans Hillewaert");
    expect(container).toHaveTextContent("(左右に黒い余白を足し、縮小して使用)");
  });

  it("クレジットの分からない写真なら何も出さない", () => {
    const { container } = render(<PhotoCredit file="unknown.webp" />);
    expect(container).toBeEmptyDOMElement();
  });
});

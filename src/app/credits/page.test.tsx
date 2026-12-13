import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import CreditsPage from "./page";

vi.mock("@/lib/photos/photos", () => ({
  PHOTOS: [
    {
      slug: "mizukurage",
      file: "mizukurage.webp",
      alt: "ミズクラゲの写真",
      credit: {
        author: "撮影者A",
        license: "CC BY 4.0",
        licenseUrl: "https://creativecommons.org/licenses/by/4.0",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:A.jpg",
      },
    },
    {
      slug: "akakurage",
      file: "akakurage.webp",
      alt: "アカクラゲの写真",
      credit: { author: "撮影者B", license: "CC0", licenseUrl: null, sourceUrl: "https://commons.wikimedia.org/wiki/File:B.jpg" },
    },
  ],
}));

describe("写真のクレジット", () => {
  it("写真ごとに、クラゲの名前(詳細へのリンク)・作者・ライセンス・出典を出す", () => {
    render(<CreditsPage />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("写真のクレジット");
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(2);

    expect(within(items[0]).getByRole("link", { name: "ミズクラゲ" })).toHaveAttribute("href", "/vote/mizukurage");
    expect(items[0]).toHaveTextContent("作者: 撮影者A");
    expect(within(items[0]).getByRole("link", { name: /CC BY 4.0/ })).toHaveAttribute(
      "href",
      "https://creativecommons.org/licenses/by/4.0",
    );
    expect(within(items[0]).getByRole("link", { name: /出典/ })).toHaveAttribute(
      "href",
      "https://commons.wikimedia.org/wiki/File:A.jpg",
    );

    // ライセンス本文の URL がなければ、名前だけ出す
    expect(items[1]).toHaveTextContent("ライセンス: CC0");
    expect(within(items[1]).queryByRole("link", { name: /CC0/ })).not.toBeInTheDocument();
  });
});

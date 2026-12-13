import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PhotoGallery } from "./PhotoGallery";

vi.mock("@/lib/photos/photos", () => ({
  creditFor: (file: string | null) =>
    file === "a.webp"
      ? {
          author: "撮影者A",
          license: "CC BY-SA 4.0",
          licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
          sourceUrl: "https://commons.wikimedia.org/wiki/File:A.jpg",
        }
      : null,
}));

describe("PhotoGallery", () => {
  it("写真ごとに、詳細ページへのリンクとクレジットを出す", () => {
    render(
      <PhotoGallery
        photos={[
          { slug: "a", name: "クラゲA", imageFile: "a.webp", imageAlt: "クラゲAの写真" },
          { slug: "b", name: "クラゲB", imageFile: "b.webp", imageAlt: "クラゲBの写真" },
        ]}
      />,
    );
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(2);
    const link = within(items[0]).getByRole("link", { name: /クラゲA/ });
    expect(link).toHaveAttribute("href", "/vote/a");
    expect(within(link).getByRole("img", { name: "クラゲAの写真" })).toBeInTheDocument();
    expect(items[0]).toHaveTextContent("写真: 撮影者A / CC BY-SA 4.0");
    expect(within(items[0]).getByRole("link", { name: /CC BY-SA 4.0/ })).toHaveAttribute(
      "href",
      "https://creativecommons.org/licenses/by-sa/4.0",
    );
    expect(within(items[0]).getByRole("link", { name: /Wikimedia Commons/ })).toHaveAttribute(
      "href",
      "https://commons.wikimedia.org/wiki/File:A.jpg",
    );
    // クレジットの分からない写真には出さない
    expect(items[1]).not.toHaveTextContent("写真:");
  });

  it("写真がなければ「準備中」", () => {
    render(<PhotoGallery photos={[]} />);
    expect(screen.getByText("写真を準備中です")).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });
});

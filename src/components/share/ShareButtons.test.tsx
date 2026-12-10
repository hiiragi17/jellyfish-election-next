import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ShareButtons } from "./ShareButtons";

const PROPS = { text: "クラゲ総選挙でミズクラゲに投票しました! #クラゲ総選挙", url: "https://example.com/vote/mizukurage", subject: "ミズクラゲ" };

afterEach(() => vi.unstubAllGlobals());

describe("ShareButtons", () => {
  it("X の投稿画面を新しいタブで開くリンクで、読み上げでは何を共有するか分かる", () => {
    render(<ShareButtons {...PROPS} />);
    const link = screen.getByRole("link", { name: /Xで共有/ });
    expect(link).toHaveAccessibleName("Xで共有する(ミズクラゲ・新しいタブで開きます)");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    const href = new URL(link.getAttribute("href") ?? "");
    expect(href.origin + href.pathname).toBe("https://x.com/intent/post");
    expect(href.searchParams.get("text")).toBe(PROPS.text);
    expect(href.searchParams.get("url")).toBe(PROPS.url);
    // ロゴは飾り
    expect(link.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("Web Share API がない端末では、OS の共有ボタンを出さない", () => {
    vi.stubGlobal("navigator", { ...navigator, share: undefined });
    render(<ShareButtons {...PROPS} />);
    expect(screen.queryByRole("button", { name: /ほかのアプリで共有/ })).toBeNull();
  });

  it("Web Share API がある端末では、OS の共有メニューを文面と URL つきで開く。閉じても例外を出さない", async () => {
    const share = vi.fn().mockRejectedValue(new DOMException("closed", "AbortError"));
    vi.stubGlobal("navigator", { ...navigator, share });
    render(<ShareButtons {...PROPS} />);
    const button = screen.getByRole("button", { name: "ほかのアプリで共有する(ミズクラゲ)" });
    fireEvent.click(button);
    expect(share).toHaveBeenCalledWith({ text: PROPS.text, url: PROPS.url });
  });
});

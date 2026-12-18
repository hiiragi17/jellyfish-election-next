import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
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

  it("copy を付けると「リンクをコピー」を出し、押すと URL をコピーして知らせる", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    render(<ShareButtons {...PROPS} copy />);
    fireEvent.click(screen.getByRole("button", { name: "リンクをコピーする(ミズクラゲ)" }));
    expect(writeText).toHaveBeenCalledWith(PROPS.url);
    // 状態の表示は、押したあとの非同期の結果(クリップボードの成功・失敗)を待ってから見る。
    // role="status" の領域は最初から空で存在するので、findByRole だけだと、結果が入る前に拾ってしまう
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("リンクをコピーしました"));
  });

  it("URL が変わったら、前の URL のコピー結果は消す(新しい URL は未コピー)", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    const { rerender } = render(<ShareButtons {...PROPS} copy />);
    fireEvent.click(screen.getByRole("button", { name: /リンクをコピー/ }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("リンクをコピーしました"));
    rerender(<ShareButtons {...PROPS} url="https://example.com/tank?t=2" copy />);
    expect(screen.getByRole("status")).toHaveTextContent("");
    expect(screen.getByRole("status")).not.toHaveTextContent("コピーしました");
  });

  it("前のコピーが遅れて終わっても、あとのコピーの失敗を上書きしない", async () => {
    let finishFirst: () => void = () => {};
    const writeText = vi
      .fn()
      .mockImplementationOnce(() => new Promise<void>((resolve) => (finishFirst = resolve)))
      .mockRejectedValueOnce(new Error("denied"));
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    const { rerender } = render(<ShareButtons {...PROPS} copy />);
    fireEvent.click(screen.getByRole("button", { name: /リンクをコピー/ }));
    rerender(<ShareButtons {...PROPS} url="https://example.com/tank?t=2" copy />);
    fireEvent.click(screen.getByRole("button", { name: /リンクをコピー/ }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("コピーできませんでした"));
    await act(async () => {
      finishFirst();
    });
    expect(screen.getByRole("status")).toHaveTextContent("コピーできませんでした");
    expect(screen.getByLabelText(/共有リンク/)).toHaveValue("https://example.com/tank?t=2");
  });

  it("コピーできなかったときは、そのことを知らせる", async () => {
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText: vi.fn().mockRejectedValue(new Error("denied")) } });
    render(<ShareButtons {...PROPS} copy />);
    fireEvent.click(screen.getByRole("button", { name: /リンクをコピー/ }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("コピーできませんでした"));
    // 手でコピーできるように、リンクを読み取り専用の入力欄に出す
    const field = screen.getByRole("textbox", { name: "共有リンク(ミズクラゲ)" });
    expect(field).toHaveValue(PROPS.url);
    expect(field).toHaveAttribute("readonly");
  });

  it("copy がなければ、コピーのボタンを出さない", () => {
    render(<ShareButtons {...PROPS} />);
    expect(screen.queryByRole("button", { name: /リンクをコピー/ })).toBeNull();
  });
});

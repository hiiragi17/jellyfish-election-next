import { describe, expect, it, vi } from "vitest";
import { loadSubsetFont } from "./font";

const CSS = `@font-face {
  font-family: 'Zen Maru Gothic';
  src: url(https://fonts.gstatic.com/l/font?kit=abc&v=v20) format('truetype');
}`;

describe("loadSubsetFont", () => {
  it("使う文字だけ(重複なし)を頼み、CSS にあるフォントファイルを取る", async () => {
    const bytes = new Uint8Array([1, 2, 3]).buffer;
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(CSS))
      .mockResolvedValueOnce(new Response(bytes));
    const font = await loadSubsetFont("クラゲクラゲ", 700, fetchMock);
    expect(new Uint8Array(font!)).toEqual(new Uint8Array([1, 2, 3]));
    const cssUrl = new URL(fetchMock.mock.calls[0][0]);
    expect(cssUrl.origin + cssUrl.pathname).toBe("https://fonts.googleapis.com/css2");
    expect(cssUrl.searchParams.get("family")).toBe("Zen Maru Gothic:wght@700");
    expect(cssUrl.searchParams.get("text")).toBe("クラゲ");
    expect(fetchMock.mock.calls[1][0]).toBe("https://fonts.gstatic.com/l/font?kit=abc&v=v20");
  });

  it("WOFF2 しかないとき・CSS やファイルが取れないとき・通信に失敗したときは null", async () => {
    const woff2 = CSS.replace("truetype", "woff2");
    expect(await loadSubsetFont("あ", 700, vi.fn().mockResolvedValue(new Response(woff2)))).toBeNull();
    expect(await loadSubsetFont("あ", 700, vi.fn().mockResolvedValue(new Response("", { status: 500 })))).toBeNull();
    const fileFails = vi
      .fn()
      .mockResolvedValueOnce(new Response(CSS))
      .mockResolvedValueOnce(new Response("", { status: 404 }));
    expect(await loadSubsetFont("あ", 700, fileFails)).toBeNull();
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await loadSubsetFont("あ", 700, vi.fn().mockRejectedValue(new Error("offline")))).toBeNull();
  });

  it("文字がなければ取りに行かない", async () => {
    const fetchMock = vi.fn();
    expect(await loadSubsetFont("", 700, fetchMock)).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

import { describe, expect, it, vi } from "vitest";
import { FORTUNES } from "@/lib/omikuji/omikuji";
import { FORTUNE_COLORS, partnerNameSize, renderOmikujiResult } from "./omikuji-card";

const draw = { year: "2027", fortune: 0, slug: "mizukurage" };

describe("おみくじの OGP 画像", () => {
  it("色は運勢の数だけあり、どれも違う", () => {
    expect(FORTUNE_COLORS).toHaveLength(FORTUNES.length);
    expect(new Set(FORTUNE_COLORS.map((c) => c.frame)).size).toBe(FORTUNES.length);
  });

  it("相棒の名前は、長くても札の幅に収まる大きさにする", () => {
    expect(partnerNameSize("ミズクラゲ")).toBe(64);
    expect(partnerNameSize("あ".repeat(40)) * 20).toBeLessThanOrEqual(560);
  });

  it("結果の画像には、相棒の名前と運勢の字を使う", async () => {
    const font = vi.fn(async () => null);
    await renderOmikujiResult(draw, async () => ({ name: "ミズクラゲ" }), font);
    expect(font).toHaveBeenCalledWith(expect.stringContaining("大吉"));
    expect(font).toHaveBeenCalledWith(expect.stringContaining("ミズクラゲ"));
  });

  it("クラゲが読めないときは、ページ用の画像にする", async () => {
    const font = vi.fn(async () => null);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    await renderOmikujiResult(
      draw,
      async () => {
        throw new Error("db down");
      },
      font,
    );
    expect(font).toHaveBeenCalledWith(expect.stringContaining("だれ"));
    vi.restoreAllMocks();
  });
});

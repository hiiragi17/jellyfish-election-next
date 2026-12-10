import { describe, expect, it } from "vitest";
import { cheerShareText, jellyfishPageUrl, votedShareText, xIntentUrl } from "./share";

describe("共有の文面と URL", () => {
  it("投票したあとの文面はハッシュタグ付き", () => {
    expect(votedShareText("ミズクラゲ")).toBe("クラゲ総選挙でミズクラゲに投票しました! #クラゲ総選挙");
  });

  it("投票していないときの文面は『投票しました』と書かない", () => {
    const text = cheerShareText("ミズクラゲ");
    expect(text).toBe("クラゲ総選挙でミズクラゲを応援しよう! #クラゲ総選挙");
    expect(text).not.toContain("投票しました");
  });

  it("詳細ページの絶対 URL を作る", () => {
    expect(jellyfishPageUrl("https://example.com", "mizukurage")).toBe("https://example.com/vote/mizukurage");
  });

  it("X の投稿画面の URL は、文面と URL をエンコードして渡す(# や & も崩れない)", () => {
    const href = xIntentUrl("A&B #クラゲ総選挙", "https://example.com/vote/a?x=1");
    const url = new URL(href);
    expect(url.origin + url.pathname).toBe("https://x.com/intent/post");
    expect(url.searchParams.get("text")).toBe("A&B #クラゲ総選挙");
    expect(url.searchParams.get("url")).toBe("https://example.com/vote/a?x=1");
    expect(href).not.toContain("#");
  });
});

describe("開票結果の共有", () => {
  it("受付中は途中経過、終わった回は結果。1位が同票なら全員を並べる", async () => {
    const { resultShareText, rankingPageUrl } = await import("./share");
    expect(resultShareText({ title: "第1回", open: true, firstNames: ["ミズクラゲ"] })).toBe(
      "クラゲ総選挙「第1回」の途中経過、いまの1位はミズクラゲ! #クラゲ総選挙",
    );
    expect(resultShareText({ title: "第1回", open: false, firstNames: ["ミズクラゲ", "タコクラゲ"] })).toBe(
      "クラゲ総選挙「第1回」の結果、1位はミズクラゲ・タコクラゲ! #クラゲ総選挙",
    );
    expect(rankingPageUrl("https://example.com", "dai1kai")).toBe("https://example.com/ranking/dai1kai");
  });
});

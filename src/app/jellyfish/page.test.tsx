// @vitest-environment node
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDb } from "@/lib/db/testing";
import { jellyfishes } from "@/lib/db/schema";

let db: Awaited<ReturnType<typeof createTestDb>> | null;
vi.mock("@/lib/db", () => ({
  getDb: () => {
    if (!db) throw new Error("DB に繋がらない");
    return db;
  },
}));

import ZukanPage from "./page";

beforeEach(async () => {
  db = await createTestDb();
});

describe("クラゲ図鑑ページ", () => {
  it("綱ごとの見出しの下に、名前(詳細へのリンク)・学名・短い紹介を並べる。票数と投票ボタンは出さない", async () => {
    await db!.insert(jellyfishes).values([
      { slug: "mizu", name: "ミズクラゲ", summary: "身近なクラゲ", scientificName: "Aurelia coerulea", phylum: "刺胞動物門", taxClass: "鉢虫綱", sortOrder: 2 },
      { slug: "kabu", name: "カブトクラゲ", summary: "光る櫛板", phylum: "有櫛動物門", taxClass: "有触手綱", sortOrder: 1 },
    ]);
    const html = renderToStaticMarkup(await ZukanPage());
    expect(html).toContain("総選挙に出ている 2 種");
    // 並び順(sortOrder)ではなく、綱の順(鉢虫綱 → 有触手綱)
    expect(html.indexOf('id="鉢虫綱-heading"')).toBeGreaterThan(-1);
    expect(html.indexOf('id="鉢虫綱-heading"')).toBeLessThan(html.indexOf('id="有触手綱-heading"'));
    expect(html).toContain('href="/vote/mizu"');
    expect(html).toContain('href="/vote/kabu"');
    expect(html).toContain('lang="la"');
    expect(html).toContain("Aurelia coerulea");
    expect(html).toContain("身近なクラゲ");
    expect(html).toContain('href="#鉢虫綱"');
    expect(html).not.toContain("応援する");
    expect(html).not.toContain("票");
  });

  it("DB に繋がらなければ、その旨を出す", async () => {
    db = null;
    vi.spyOn(console, "error").mockImplementation(() => {});
    const html = renderToStaticMarkup(await ZukanPage());
    expect(html).toContain("ただいま読み込めませんでした");
  });
});

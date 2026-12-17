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

import TankPage, { generateMetadata } from "./page";
import { DEFAULT_TANK_CONFIG } from "@/lib/tank/config";
import { encodeShare } from "@/lib/tank/share";

beforeEach(async () => {
  db = await createTestDb();
});

const search = (t?: string) => ({ searchParams: Promise.resolve(t === undefined ? {} : { t }) });

describe("水槽づくりページ", () => {
  it("DB のクラゲを、並び順のカードとして出す", async () => {
    await db!.insert(jellyfishes).values([
      { slug: "mizukurage", name: "ミズクラゲ", summary: "身近", taxClass: "鉢虫綱", sortOrder: 2 },
      { slug: "akakurage", name: "アカクラゲ", summary: "しま", taxClass: "鉢虫綱", sortOrder: 1 },
    ]);
    const html = renderToStaticMarkup(await TankPage(search()));
    expect(html).toContain("2種類のクラゲ");
    expect(html.indexOf("アカクラゲ")).toBeLessThan(html.indexOf("ミズクラゲ"));
    expect(html).toContain('aria-pressed="false"');
  });

  it("DB に繋がらないときは、読み込めなかったと伝える", async () => {
    db = null;
    const html = renderToStaticMarkup(await TankPage(search()));
    expect(html).toContain("読み込めませんでした");
  });

  describe("共有リンク(#101)", () => {
    beforeEach(async () => {
      await db!.insert(jellyfishes).values([
        { slug: "mizukurage", name: "ミズクラゲ", summary: "身近", taxClass: "鉢虫綱", sortOrder: 1 },
        { slug: "akakurage", name: "アカクラゲ", summary: "しま", taxClass: "鉢虫綱", sortOrder: 2 },
      ]);
    });

    it("共有リンクは、その水槽を「ながめる」だけで出す(名前が見出し、手順は出さない)", async () => {
      const t = encodeShare({ picks: { mizukurage: 2 }, config: { ...DEFAULT_TANK_CONFIG, name: "ゆらゆら" } })!;
      const html = renderToStaticMarkup(await TankPage(search(t)));
      expect(html).toContain("ゆらゆら");
      expect(html).toContain("自分もつくる");
      expect(html).not.toContain("水槽づくりの手順");
    });

    it("壊れたリンクは、ふつうの水槽づくりに戻る", async () => {
      const html = renderToStaticMarkup(await TankPage(search("broken")));
      expect(html).toContain("2種類のクラゲ");
      expect(html).not.toContain("自分もつくる");
    });

    it("名前の HTML は、そのまま出さずにエスケープする", async () => {
      const t = encodeShare({ picks: { mizukurage: 1 }, config: { ...DEFAULT_TANK_CONFIG, name: "<img src=x onerror=1>" } })!;
      const html = renderToStaticMarkup(await TankPage(search(t)));
      expect(html).not.toContain("<img src=x");
      expect(html).toContain("&lt;img");
    });

    it("メタデータ: 共有リンクは名前をタイトルにして、検索には載せない", async () => {
      const t = encodeShare({ picks: { mizukurage: 1 }, config: { ...DEFAULT_TANK_CONFIG, name: "ゆらゆら" } })!;
      const m = await generateMetadata(search(t));
      expect(m.title).toBe("ゆらゆら");
      expect(m.robots).toEqual({ index: false });
      expect((await generateMetadata(search())).title).toBe("水槽をつくる");
    });
  });
});

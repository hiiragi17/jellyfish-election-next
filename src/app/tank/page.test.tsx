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

import TankPage from "./page";

beforeEach(async () => {
  db = await createTestDb();
});

describe("水槽づくりページ", () => {
  it("DB のクラゲを、並び順のカードとして出す", async () => {
    await db!.insert(jellyfishes).values([
      { slug: "mizukurage", name: "ミズクラゲ", summary: "身近", taxClass: "鉢虫綱", sortOrder: 2 },
      { slug: "akakurage", name: "アカクラゲ", summary: "しま", taxClass: "鉢虫綱", sortOrder: 1 },
    ]);
    const html = renderToStaticMarkup(await TankPage());
    expect(html).toContain("2種類のクラゲ");
    expect(html.indexOf("アカクラゲ")).toBeLessThan(html.indexOf("ミズクラゲ"));
    expect(html).toContain('aria-pressed="false"');
  });

  it("DB に繋がらないときは、読み込めなかったと伝える", async () => {
    db = null;
    const html = renderToStaticMarkup(await TankPage());
    expect(html).toContain("読み込めませんでした");
  });
});

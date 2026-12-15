// @vitest-environment node
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { jellyfishes } from "@/lib/db/schema";
import { createTestDb } from "@/lib/db/testing";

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
  it("見た目データのあるクラゲだけを、一覧に出す", async () => {
    await db!.insert(jellyfishes).values([
      { slug: "mizukurage", name: "ミズクラゲ", summary: "身近", taxClass: "鉢虫綱", sortOrder: 1 },
      { slug: "new-one", name: "あたらしい子", summary: "管理画面で増えた", taxClass: "鉢虫綱", sortOrder: 2 },
    ]);
    const html = renderToStaticMarkup(await TankPage());
    expect(html).toContain("わたしのクラゲ水槽");
    expect(html).toContain("1種類のクラゲから");
    expect(html).toContain("ミズクラゲ");
    expect(html).not.toContain("あたらしい子");
  });

  it("DB に繋がらなければ、読み込めなかったと伝える", async () => {
    db = null;
    const html = renderToStaticMarkup(await TankPage());
    expect(html).toContain("ただいま読み込めませんでした");
    expect(html).not.toContain("えらんだクラゲ");
  });
});

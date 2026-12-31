// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { createTestDb } from "@/lib/db/testing";
import { elections, jellyfishes } from "@/lib/db/schema";
import robots from "./robots";
import { buildSitemap } from "./sitemap";

vi.mock("@/lib/db", () => ({ getDb: () => undefined }));

const B = "https://kurage.example";

describe("サイトマップ", () => {
  it("固定のページ・クラゲの詳細・前の回の結果を載せる(いちばん新しい回は /ranking と同じなので載せない)", async () => {
    const db = await createTestDb();
    await db.insert(jellyfishes).values([
      { slug: "mizu", name: "ミズクラゲ", summary: "", sortOrder: 1 },
      { slug: "tako", name: "タコクラゲ", summary: "", sortOrder: 2 },
    ]);
    await db.insert(elections).values([
      { slug: "r1", title: "第1回", startsOn: "2000-01-01", endsOn: "2000-01-31" },
      { slug: "r2", title: "第2回", startsOn: "2000-02-01", endsOn: "2999-12-31" },
      { slug: "r3", title: "第3回", startsOn: "2999-01-01", endsOn: "2999-02-01" },
    ]);
    const urls = (await buildSitemap(() => db, B)).map((e) => e.url);
    expect(urls).toEqual([B, `${B}/vote`, `${B}/ranking`, `${B}/jellyfish`, `${B}/tank`, `${B}/omikuji`, `${B}/references`, `${B}/credits`, `${B}/terms`, `${B}/privacy`, `${B}/vote/mizu`, `${B}/vote/tako`, `${B}/ranking/r1`]);
  });

  it("DB に繋がらなければ、固定のページだけ", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const urls = (
      await buildSitemap(() => {
        throw new Error("x");
      }, B)
    ).map((e) => e.url);
    expect(urls).toEqual([B, `${B}/vote`, `${B}/ranking`, `${B}/jellyfish`, `${B}/tank`, `${B}/omikuji`, `${B}/references`, `${B}/credits`, `${B}/terms`, `${B}/privacy`]);
  });

  it("robots は API を外し、サイトマップの場所を示す", () => {
    const r = robots();
    expect(r.rules).toEqual({ userAgent: "*", allow: "/", disallow: "/api/" });
    expect(r.sitemap).toMatch(/\/sitemap\.xml$/);
  });
});

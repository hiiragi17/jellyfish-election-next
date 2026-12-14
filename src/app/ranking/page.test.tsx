// @vitest-environment node
import { renderToStaticMarkup } from "react-dom/server";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDb } from "@/lib/db/testing";
import { elections, jellyfishes, votes } from "@/lib/db/schema";

let db: Awaited<ReturnType<typeof createTestDb>>;
vi.mock("@/lib/db", () => ({ getDb: () => db }));
// 404 は next/navigation の notFound() が投げるので、テストでは目印の例外にする
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));
// next/link は、サーバー描画のテストでもそのまま使える

import RankingPage, { generateMetadata as latestMetadata } from "./page";
import RoundRankingPage, { generateMetadata } from "./[slug]/page";

const params = (slug: string) => ({ params: Promise.resolve({ slug }) });

beforeEach(async () => {
  db = await createTestDb();
  await db.insert(elections).values({ slug: "now", title: "第1回", startsOn: "2000-01-01", endsOn: "2999-12-31" });
  await db.insert(jellyfishes).values(
    ["a", "b", "c", "d", "e"].map((s, i) => ({ slug: s, name: `名${s}`, summary: s, sortOrder: i + 1 })),
  );
});

const cast = (jellyfishId: number, n: number) =>
  db
    .insert(votes)
    .values(Array.from({ length: n }, (_, i) => ({ electionId: 1, jellyfishId, voterHash: `v${jellyfishId}-${i}`, ipHash: `i${jellyfishId}-${i}`, voterSlot: 1, ipSlot: 1 })));

describe("開票結果ページ", () => {
  it("1位をセンターに、2・3位をカードに、4位以降を棒グラフ付きの一覧にする", async () => {
    await cast(1, 8);
    await cast(2, 6);
    await cast(3, 4);
    await cast(4, 2);
    await cast(5, 1);
    const html = renderToStaticMarkup(await RankingPage());
    expect(html).toContain("第1回");
    expect(html).toContain("投票は受付中");
    expect(html.indexOf("名a")).toBeLessThan(html.indexOf("名b"));
    expect(html).toContain("第1位");
    expect(html).toContain("第2位");
    expect(html).toContain("第3位");
    expect(html).toContain("4位");
    expect(html).toContain("width:25%"); // 2票 / 最多8票
    expect(html).toContain('href="/vote/a"');
  });

  it("同票は同順位で、3位が2人いれば2人とも表彰台に載る(一覧に残らない)", async () => {
    await cast(1, 8);
    await cast(2, 6);
    await cast(3, 4);
    await cast(4, 4);
    await cast(5, 1);
    const html = renderToStaticMarkup(await RankingPage());
    expect(html.match(/第3位/g)).toHaveLength(2);
    expect(html).toContain("5位");
    expect(html).not.toContain('<span class="result-row-rank">3位</span>');
    expect(html).not.toContain('<span class="result-row-rank">4位</span>'); // 4位は空き(1,2,3,3,5)
  });

  it("1位が同票なら、2人とも1位のカードになる(2位以下の枠に入らない)", async () => {
    await cast(1, 5);
    await cast(2, 5);
    await cast(3, 2);
    const html = renderToStaticMarkup(await RankingPage());
    expect(html.match(/第1位/g)).toHaveLength(4); // aria-label とラベルで、2人分
    expect(html).toContain("第3位"); // 1,1,3 なので、3位が1人
    expect(html).not.toContain("第2位");
  });

  it("受付中は『途中経過を共有』。1位が同票なら全員の名前を並べ、説明文も途中経過にする", async () => {
    await cast(1, 5);
    await cast(2, 5);
    const html = renderToStaticMarkup(await RankingPage());
    expect(html).toContain("途中経過を共有");
    const href = /href="(https:\/\/x\.com\/intent\/post\?[^"]+)"/.exec(html)?.[1].replaceAll("&amp;", "&");
    const url = new URL(href ?? "");
    expect(url.searchParams.get("text")).toBe("クラゲ総選挙「第1回」の途中経過、いまの1位は名a・名b! #クラゲ総選挙");
    expect(new URL(url.searchParams.get("url") ?? "").pathname).toBe("/ranking/now");
    expect((await latestMetadata()).description).toBe("クラゲ総選挙「第1回」の途中経過。いまの1位は名a・名b(全10票)。");
  });

  it("票がまだないときは、順位は出さずに案内して、候補のクラゲは一覧に残す", async () => {
    const html = renderToStaticMarkup(await RankingPage());
    expect(html).toContain("まだ票が入っていません");
    expect(html).not.toContain("第1位");
    for (const s of ["a", "b", "c", "d", "e"]) expect(html).toContain(`href="/vote/${s}"`);
  });
});

describe("過去の回の結果", () => {
  // 1回目(終了) → 2回目(開催中) → 3回目(まだ始まっていない)
  beforeEach(async () => {
    await db.update(elections).set({ slug: "r1", title: "第1回", startsOn: "2000-01-01", endsOn: "2000-01-31" });
    await db.insert(elections).values([
      { slug: "r2", title: "第2回", startsOn: "2000-02-01", endsOn: "2999-12-31" },
      { slug: "r3", title: "第3回", startsOn: "2999-01-01", endsOn: "2999-02-01" },
    ]);
    await cast(1, 3); // 第1回(electionId 1)の票
  });

  it("/ranking は新しい回。回の切り替えに、始まった回だけが新しい順に並ぶ", async () => {
    const html = renderToStaticMarkup(await RankingPage());
    expect(html).toContain('aria-label="回の切り替え"');
    expect(html).toContain('<a class="result-round-link" aria-current="page" href="/ranking">第2回</a>');
    expect(html).toContain('href="/ranking/r1"');
    expect(html).not.toContain("第3回");
    expect(html.indexOf(">第2回</a>")).toBeLessThan(html.indexOf(">第1回</a>"));
    expect(html).toContain("まだ票が入っていません"); // 第1回の票は第2回に数えない
  });

  it("/ranking/<slug> は、その回の最終結果。受付中の回があれば投票へ誘う", async () => {
    const html = renderToStaticMarkup(await RoundRankingPage(params("r1")));
    expect(html).toContain("全3票の最終結果です");
    expect(html).toContain('aria-current="page" href="/ranking/r1"');
    expect(html).toContain("推しに投票する");
    const meta = await generateMetadata(params("r1"));
    expect(meta.title).toBe("第1回の結果");
    expect(meta.description).toBe("クラゲ総選挙「第1回」の最終結果。1位は名a(全3票)。");
    expect(meta.openGraph).toMatchObject({ title: "第1回の結果 | クラゲ総選挙", url: "/ranking/r1" });
    // 画像の URL に総票数を付ける(票が入ると変わり、X などが古い画像を使い回さない)
    expect(meta.openGraph).toMatchObject({ images: [{ url: expect.stringMatching(/^\/ranking\/r1\/opengraph-image\?v=[0-9a-z]+$/) }] });
    expect(meta.twitter).toMatchObject({ images: [{ url: expect.stringMatching(/^\/ranking\/r1\/twitter-image\?v=[0-9a-z]+$/) }] });
  });

  it("終わった回は『結果を共有』。文面は1位の名前つきで、URL はその回のページ", async () => {
    const html = renderToStaticMarkup(await RoundRankingPage(params("r1")));
    expect(html).toContain("結果を共有");
    const href = /href="(https:\/\/x\.com\/intent\/post\?[^"]+)"/.exec(html)?.[1].replaceAll("&amp;", "&");
    const url = new URL(href ?? "");
    expect(url.searchParams.get("text")).toBe("クラゲ総選挙「第1回」の結果、1位は名a! #クラゲ総選挙");
    expect(new URL(url.searchParams.get("url") ?? "").pathname).toBe("/ranking/r1");
    expect(new URL(url.searchParams.get("url") ?? "").searchParams.get("v")).toBeTruthy();
  });

  it("票が入っていない回は、共有を出さない。/ranking の説明文もそう書く", async () => {
    const html = renderToStaticMarkup(await RankingPage());
    expect(html).not.toContain("を共有");
    expect((await latestMetadata()).description).toBe("クラゲ総選挙「第2回」の開票結果。まだ票が入っていません。");
  });

  it("まだ始まっていない回や、ない回は 404", async () => {
    await expect(RoundRankingPage(params("r3"))).rejects.toThrow("NOT_FOUND");
    await expect(RoundRankingPage(params("nope"))).rejects.toThrow("NOT_FOUND");
  });

  it("受付中の回がなければ、次回を待つ案内", async () => {
    await db.update(elections).set({ endsOn: "2000-02-28" }).where(eq(elections.slug, "r2"));
    const html = renderToStaticMarkup(await RoundRankingPage(params("r1")));
    expect(html).toContain("次回の投票を待つ");
  });
});

// @vitest-environment node
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDb } from "@/lib/db/testing";
import { elections, jellyfishes, votes } from "@/lib/db/schema";

let db: Awaited<ReturnType<typeof createTestDb>>;
vi.mock("@/lib/db", () => ({ getDb: () => db }));
// next/link は、サーバー描画のテストでもそのまま使える

import RankingPage from "./page";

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

  it("票がまだないときは、順位は出さずに案内して、候補のクラゲは一覧に残す", async () => {
    const html = renderToStaticMarkup(await RankingPage());
    expect(html).toContain("まだ票が入っていません");
    expect(html).not.toContain("第1位");
    for (const s of ["a", "b", "c", "d", "e"]) expect(html).toContain(`href="/vote/${s}"`);
  });
});

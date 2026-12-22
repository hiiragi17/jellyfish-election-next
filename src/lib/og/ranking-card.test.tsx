// @vitest-environment node
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDb } from "@/lib/db/testing";
import { elections, jellyfishes, votes } from "@/lib/db/schema";
import * as latestOg from "@/app/ranking/opengraph-image";
import * as latestTwitter from "@/app/ranking/twitter-image";
import * as roundOg from "@/app/ranking/[slug]/opengraph-image";
import * as roundTwitter from "@/app/ranking/[slug]/twitter-image";
import { loadRankingPageData } from "@/lib/vote/page-data";
import { OG_CONTENT_TYPE, OG_SIZE } from "./parts";
import { MAX_ROWS, RANKING_OG_ALT, RankingCard, rankingCardContent, rankingCardText, renderRankingCard } from "./ranking-card";

let db: Awaited<ReturnType<typeof createTestDb>>;
beforeEach(async () => {
  db = await createTestDb();
  await db.insert(elections).values({ slug: "now", title: "第1回", startsOn: "2000-01-01", endsOn: "2999-12-31" });
  await db.insert(jellyfishes).values(
    ["a", "b", "c", "d", "e", "f", "g"].map((s, i) => ({ slug: s, name: `名${s}`, summary: s, color: `#00000${i}`, sortOrder: i + 1 })),
  );
});

const cast = (jellyfishId: number, n: number) =>
  db
    .insert(votes)
    .values(Array.from({ length: n }, (_, i) => ({ electionId: 1, jellyfishId, voterHash: `v${jellyfishId}-${i}`, ipHash: `i${jellyfishId}-${i}`, voterSlot: 1, ipSlot: 1 })));

const ready = (items: { name: string; votes: number; rank: number; slug?: string }[], open = true) => ({
  status: "ready" as const,
  election: { id: 1, slug: "now", title: "第1回", startsOn: "2000-01-01", endsOn: "2999-12-31", createdAt: new Date() },
  open,
  daysToResult: open ? 31 : null,
  items: items.map((i, n) => ({ ...i, id: n, slug: i.slug ?? `s${n}`, summary: "", color: "#ff9ecb", imageFile: null, imageAlt: null })),
  total: items.reduce((s, i) => s + i.votes, 0),
  rounds: [],
  voting: open,
});

describe("開票結果の OGP 画像", () => {
  it("3位以内(同票は同順位)を載せ、4位以下は載せない", () => {
    const c = rankingCardContent(
      ready([
        { name: "A", votes: 8, rank: 1 },
        { name: "B", votes: 6, rank: 2 },
        { name: "C", votes: 4, rank: 3 },
        { name: "D", votes: 4, rank: 3 },
        { name: "E", votes: 1, rank: 5 },
      ]),
    );
    expect(c.rows.map((r) => r.name)).toEqual(["A", "B", "C", "D"]);
    expect(c.more).toBe(0);
    expect(c.title).toBe("第1回");
  });

  it("3位以内が多すぎる(同票)ときは MAX_ROWS までにして、残りの数を出す", () => {
    const c = rankingCardContent(ready(Array.from({ length: 7 }, (_, i) => ({ name: `N${i}`, votes: 1, rank: 1 }))));
    expect(c.rows).toHaveLength(MAX_ROWS);
    expect(c.more).toBe(7 - MAX_ROWS);
    const html = renderToStaticMarkup(<RankingCard {...c} withText />);
    expect(html).toContain(`ほか${7 - MAX_ROWS}匹`);
  });

  it("1位のクラゲの絵は、水槽づくりと同じ種ごとの絵にする。順位がないときは汎用のクラゲ", () => {
    const first = rankingCardContent(
      ready([
        { name: "A", votes: 3, rank: 1, slug: "akakurage" },
        { name: "B", votes: 1, rank: 2, slug: "mizukurage" },
      ]),
    );
    const html = renderToStaticMarkup(<RankingCard {...first} withText />);
    expect(html).not.toContain("var(--c)");
    expect(html).toContain('d="M30 112 C30 52 66 20 100 20'); // 1位(アカクラゲ)の nettle の傘
    expect(html).not.toContain('d="M14 120 C14 90 56 70'); // 2位(ミズクラゲ)の moon の傘は使わない
    expect(html).not.toContain('d="M28 120 C28 56 66 20 100 20'); // 汎用クラゲでもない
    const none = renderToStaticMarkup(<RankingCard {...rankingCardContent({ status: "empty" })} withText />);
    expect(none).toContain('d="M28 120 C28 56 66 20 100 20'); // 汎用クラゲの傘
  });

  it("票が入っていない・回がない・読めないときは、順位を載せない", () => {
    expect(rankingCardContent(ready([{ name: "A", votes: 0, rank: 1 }])).rows).toEqual([]);
    expect(rankingCardContent({ status: "empty" }).title).toBeNull();
    expect(rankingCardContent({ status: "unavailable" }).rows).toEqual([]);
  });

  it("受付中は途中経過、終わった回は最終結果と書く。フォントは画像の文字を全部含めて頼む", () => {
    const items = [{ name: "ミズクラゲ", votes: 1234, rank: 1 }];
    const open = renderToStaticMarkup(<RankingCard {...rankingCardContent(ready(items))} withText />);
    expect(open).toContain("途中経過");
    expect(open).toContain("ミズクラゲ");
    expect(open).toContain("1,234票");
    const closedContent = rankingCardContent(ready(items, false));
    expect(renderToStaticMarkup(<RankingCard {...closedContent} withText />)).toContain("最終結果");
    const text = rankingCardText(closedContent);
    for (const ch of "最終結果(全1,234票)ミズクラゲ第1回位") expect(text).toContain(ch);
  });

  it("フォントが取れなければ文字を描かない", () => {
    const html = renderToStaticMarkup(<RankingCard {...rankingCardContent(ready([{ name: "ミズクラゲ", votes: 1, rank: 1 }]))} withText={false} />);
    expect(html).not.toContain("ミズクラゲ");
    expect(html).toContain("<svg");
  });

  it("DB から上位を読んで PNG を返す。ない回でも画像は返す", async () => {
    await cast(2, 3);
    await cast(1, 1);
    const loadFont = vi.fn().mockResolvedValue(null);
    const res = await renderRankingCard((slug) => loadRankingPageData(() => db, slug), undefined, loadFont);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(loadFont.mock.calls[0][0]).toContain("名b");
    expect((await renderRankingCard((slug) => loadRankingPageData(() => db, slug), "nai", loadFont)).status).toBe(200);
  });

  it("opengraph-image・twitter-image の設定は、共通の値と同じ", () => {
    for (const mod of [latestOg, latestTwitter, roundOg, roundTwitter]) {
      expect(mod.alt).toBe(RANKING_OG_ALT);
      expect(mod.size).toEqual(OG_SIZE);
      expect(mod.contentType).toBe(OG_CONTENT_TYPE);
    }
  });
});

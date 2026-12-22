// @vitest-environment node
import { sql } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDb } from "@/lib/db/testing";
import { elections, jellyfishes, votes } from "@/lib/db/schema";
import { loadDetailPageData, loadRankingPageData, loadVotePageData } from "./page-data";

let db: Awaited<ReturnType<typeof createTestDb>>;
beforeEach(async () => {
  db = await createTestDb();
  await db.insert(elections).values({ slug: "now", title: "開催中", startsOn: "2000-01-01", endsOn: "2999-12-31" });
  await db.insert(jellyfishes).values([
    { slug: "a", name: "A", summary: "a", sortOrder: 1 },
    { slug: "b", name: "B", summary: "b", sortOrder: 2 },
  ]);
});

describe("loadVotePageData", () => {
  it("開催中の回があれば、その回のランキングを返す(票ゼロのクラゲも含む)", async () => {
    const data = await loadVotePageData(() => db);
    expect(data.status).toBe("open");
    if (data.status === "open") expect(data.items.map((i) => i.slug)).toEqual(["a", "b"]);
  });

  it("開催中の回がなければ closed", async () => {
    await db.execute(sql`update elections set ends_on = '2000-12-31'`);
    expect(await loadVotePageData(() => db)).toEqual({ status: "closed" });
  });

  it("DB に繋がらなければ unavailable(ページは落とさない)", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const data = await loadVotePageData(() => {
      throw new Error("DATABASE_URL が設定されていません");
    });
    expect(data).toEqual({ status: "unavailable" });
  });
});

describe("loadDetailPageData", () => {
  beforeEach(async () => {
    await db.insert(jellyfishes).values([
      { slug: "c", name: "C", summary: "c", color: "#111111", sortOrder: 3 },
      { slug: "d", name: "D", summary: "d", color: "#111111", sortOrder: 4 },
    ]);
  });

  it("slug のクラゲと、同じ色のほかのクラゲ(自分は除く)、開催中の票数・順位を返す", async () => {
    const [election] = await db.select().from(elections);
    const [d] = await db.select().from(jellyfishes).where(sql`slug = 'd'`);
    await db.insert(votes).values(
      [1, 2].map((n) => ({
        electionId: election.id,
        jellyfishId: d.id,
        voterHash: `v${n}`,
        ipHash: `i${n}`,
        voterSlot: 1,
        ipSlot: n,
      })),
    );
    const data = await loadDetailPageData(() => db, "c");
    expect(data.status).toBe("found");
    if (data.status === "found") {
      expect(data.jellyfish.slug).toBe("c");
      expect(data.related.map((r) => r.slug)).toEqual(["d"]);
      expect(data.current).toMatchObject({ votes: 0, rank: 2 });
    }
    const dd = await loadDetailPageData(() => db, "d");
    if (dd.status === "found") expect(dd.current).toMatchObject({ votes: 2, rank: 1 });
  });

  it("開催中の回がなければ、票数なし(current が null)で詳細だけ返す", async () => {
    await db.execute(sql`update elections set ends_on = '2000-12-31'`);
    const data = await loadDetailPageData(() => db, "a");
    expect(data.status).toBe("found");
    if (data.status === "found") expect(data.current).toBeNull();
  });

  it("ないクラゲは not_found、DB に繋がらなければ unavailable", async () => {
    expect(await loadDetailPageData(() => db, "nothing")).toEqual({ status: "not_found" });
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(
      await loadDetailPageData(() => {
        throw new Error("x");
      }, "a"),
    ).toEqual({ status: "unavailable" });
  });
});

describe("loadRankingPageData", () => {
  it("受付中の回は、開票(終了日の翌日)までの日数を返す。最終日は1。終わった回は null", async () => {
    await db.execute(sql`update elections set ends_on = '2026-12-31'`);
    const at = async (iso: string) => {
      const data = await loadRankingPageData(() => db, undefined, Date.parse(iso));
      return data.status === "ready" ? data.daysToResult : "not ready";
    };
    expect(await at("2026-12-22T12:00:00+09:00")).toBe(10);
    expect(await at("2026-12-31T23:59:59+09:00")).toBe(1);
    expect(await at("2027-01-01T00:00:00+09:00")).toBeNull();
  });

  it("開催中の回のランキングと総票数を返す(open=true)", async () => {
    const [election] = await db.select().from(elections);
    const [b] = await db.select().from(jellyfishes).where(sql`slug = 'b'`);
    await db.insert(votes).values({ electionId: election.id, jellyfishId: b.id, voterHash: "v", ipHash: "i", voterSlot: 1, ipSlot: 1 });
    const data = await loadRankingPageData(() => db);
    expect(data.status).toBe("ready");
    if (data.status === "ready") {
      expect(data.open).toBe(true);
      expect(data.total).toBe(1);
      expect(data.items.map((i) => [i.slug, i.votes, i.rank])).toEqual([
        ["b", 1, 1],
        ["a", 0, 2],
      ]);
    }
  });

  it("終わった回しかなければ、その回の結果を返す(open=false)。新しい回があればそちらを優先", async () => {
    await db.execute(sql`update elections set starts_on = '2000-01-01', ends_on = '2000-12-31'`);
    let data = await loadRankingPageData(() => db);
    expect(data.status === "ready" && data.open).toBe(false);
    await db.insert(elections).values({ slug: "newer", title: "新しい回", startsOn: "2001-01-01", endsOn: "2001-12-31" });
    data = await loadRankingPageData(() => db);
    expect(data.status === "ready" && data.election.slug).toBe("newer");
  });

  it("まだ始まっていない回しかなければ empty、DB に繋がらなければ unavailable", async () => {
    await db.execute(sql`update elections set starts_on = '2999-01-01', ends_on = '2999-12-31'`);
    expect(await loadRankingPageData(() => db)).toEqual({ status: "empty" });
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(
      await loadRankingPageData(() => {
        throw new Error("x");
      }),
    ).toEqual({ status: "unavailable" });
  });
});

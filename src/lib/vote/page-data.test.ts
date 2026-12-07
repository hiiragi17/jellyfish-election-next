// @vitest-environment node
import { sql } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDb } from "@/lib/db/testing";
import { elections, jellyfishes, votes } from "@/lib/db/schema";
import { loadDetailPageData, loadVotePageData } from "./page-data";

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

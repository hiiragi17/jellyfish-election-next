// @vitest-environment node
import { sql } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDb } from "@/lib/db/testing";
import { elections, jellyfishes } from "@/lib/db/schema";
import { loadVotePageData } from "./page-data";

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

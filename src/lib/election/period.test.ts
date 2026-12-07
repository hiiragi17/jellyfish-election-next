// @vitest-environment node
import { sql } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDb } from "@/lib/db/testing";
import { elections } from "@/lib/db/schema";
import { daysBetween, jstToday, loadElectionStatus } from "./period";

describe("jstToday / daysBetween", () => {
  it("JST の日付は UTC 15:00 で切り替わる", () => {
    expect(jstToday(Date.parse("2026-12-07T14:59:59Z"))).toBe("2026-12-07");
    expect(jstToday(Date.parse("2026-12-07T15:00:00Z"))).toBe("2026-12-08");
  });

  it("日付の差を日数で返す(月またぎ・同日)", () => {
    expect(daysBetween("2026-12-30", "2027-01-02")).toBe(3);
    expect(daysBetween("2026-12-07", "2026-12-07")).toBe(0);
  });
});

describe("loadElectionStatus", () => {
  let db: Awaited<ReturnType<typeof createTestDb>>;
  // DB の「今日」は本物の now() なので、テストの回は今日を基準に作る
  const now = Date.now();
  const today = jstToday(now);
  const shift = (days: number) => new Date(Date.parse(`${today}T00:00:00Z`) + days * 86400000).toISOString().slice(0, 10);

  beforeEach(async () => {
    db = await createTestDb();
  });

  it("開催中なら、開票(終了日の翌日)までの日数。最終日は 1", async () => {
    await db.insert(elections).values({ slug: "now", title: "第1回", startsOn: shift(-3), endsOn: shift(2) });
    expect(await loadElectionStatus(() => db, now)).toEqual({ kind: "open", title: "第1回", daysToResult: 3 });
    await db.execute(sql`update elections set ends_on = ${today}`);
    expect(await loadElectionStatus(() => db, now)).toEqual({ kind: "open", title: "第1回", daysToResult: 1 });
  });

  it("期間が重なり、新しい回だけ先に終わっても、まだ受付中の古い回を開催中とする", async () => {
    await db.insert(elections).values([
      { slug: "long", title: "第1回", startsOn: shift(-10), endsOn: shift(4) },
      { slug: "short", title: "第2回", startsOn: shift(-5), endsOn: shift(-1) },
      { slug: "next", title: "第3回", startsOn: shift(7), endsOn: shift(20) },
    ]);
    expect(await loadElectionStatus(() => db, now)).toEqual({ kind: "open", title: "第1回", daysToResult: 5 });
  });

  it("判定も日数も、渡した now の JST 日付だけで決める(DB の now() には頼らない)", async () => {
    await db.insert(elections).values([
      { slug: "a", title: "第1回", startsOn: "2030-01-01", endsOn: "2030-01-01" },
      { slug: "b", title: "第2回", startsOn: "2030-01-05", endsOn: "2030-01-10" },
    ]);
    // 2029-12-31 23:59 JST はまだ前日。0:00 を過ぎたら開催中で、その日が最終日
    expect(await loadElectionStatus(() => db, Date.parse("2029-12-31T14:59:59Z"))).toEqual({
      kind: "upcoming",
      title: "第1回",
      daysToStart: 1,
    });
    expect(await loadElectionStatus(() => db, Date.parse("2029-12-31T15:00:00Z"))).toEqual({
      kind: "open",
      title: "第1回",
      daysToResult: 1,
    });
    expect(await loadElectionStatus(() => db, Date.parse("2030-01-02T03:00:00Z"))).toEqual({
      kind: "upcoming",
      title: "第2回",
      daysToStart: 3,
    });
  });

  it("開催中の回がなく、次の回が先にあれば、開始までの日数(終わった回より優先)", async () => {
    await db.insert(elections).values([
      { slug: "old", title: "第1回", startsOn: shift(-30), endsOn: shift(-10) },
      { slug: "next", title: "第2回", startsOn: shift(5), endsOn: shift(20) },
    ]);
    expect(await loadElectionStatus(() => db, now)).toEqual({ kind: "upcoming", title: "第2回", daysToStart: 5 });
  });

  it("終わった回しかなければ ended、回がなければ none、DB に繋がらなければ unavailable", async () => {
    expect(await loadElectionStatus(() => db, now)).toEqual({ kind: "none" });
    await db.insert(elections).values({ slug: "old", title: "第1回", startsOn: shift(-30), endsOn: shift(-1) });
    expect(await loadElectionStatus(() => db, now)).toEqual({ kind: "ended", title: "第1回" });
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(
      await loadElectionStatus(() => {
        throw new Error("x");
      }, now),
    ).toEqual({ kind: "unavailable" });
  });
});

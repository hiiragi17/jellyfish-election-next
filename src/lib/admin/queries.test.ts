// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "@/lib/db/testing";
import { elections, jellyfishes, votes } from "@/lib/db/schema";
import {
  countVotesForJellyfish,
  createElection,
  createJellyfish,
  deleteJellyfish,
  findOverlappingElection,
  getJellyfishById,
  isUniqueViolation,
  listElectionsForAdmin,
  listJellyfishesForAdmin,
  updateElection,
  updateJellyfish,
} from "./queries";

let db: Awaited<ReturnType<typeof createTestDb>>;
beforeEach(async () => {
  db = await createTestDb();
  await db.insert(elections).values([
    { slug: "e1", title: "第1回", startsOn: "2026-01-01", endsOn: "2026-01-31" },
    { slug: "e2", title: "第2回", startsOn: "2026-06-01", endsOn: "2026-06-30" },
  ]);
  await db.insert(jellyfishes).values([
    { slug: "a", name: "A", summary: "a", sortOrder: 2 },
    { slug: "b", name: "B", summary: "b", sortOrder: 1 },
  ]);
  await db.insert(votes).values([
    { electionId: 1, jellyfishId: 1, voterHash: "v1", ipHash: "i1", voterSlot: 1, ipSlot: 1 },
    { electionId: 2, jellyfishId: 1, voterHash: "v2", ipHash: "i2", voterSlot: 1, ipSlot: 1 },
  ]);
});

const base = { summary: "s", description: "", color: "#ff9ecb", sortOrder: 0 };

describe("クラゲの管理", () => {
  it("一覧は並び順で、すべての回の票を合計して出す", async () => {
    const rows = await listJellyfishesForAdmin(db);
    expect(rows.map((r) => [r.slug, r.votes])).toEqual([
      ["b", 0],
      ["a", 2],
    ]);
  });

  it("追加・更新でき、URL 名の重複は一意制約の違反になる", async () => {
    const id = await createJellyfish(db, { ...base, slug: "c", name: "C" });
    expect((await getJellyfishById(db, id))?.name).toBe("C");
    expect(await updateJellyfish(db, id, { ...base, slug: "c", name: "シー" })).toBe(true);
    expect((await getJellyfishById(db, id))?.name).toBe("シー");
    expect(await updateJellyfish(db, 9999, { ...base, slug: "z", name: "Z" })).toBe(false);
    const dup = await createJellyfish(db, { ...base, slug: "a", name: "dup" }).catch((e: unknown) => e);
    expect(isUniqueViolation(dup)).toBe(true);
    expect(isUniqueViolation(new Error("other"))).toBe(false);
  });

  it("削除すると、そのクラゲの票も消える", async () => {
    expect(await countVotesForJellyfish(db, 1)).toBe(2);
    expect(await deleteJellyfish(db, 1)).toBe(true);
    expect(await getJellyfishById(db, 1)).toBeNull();
    expect(await countVotesForJellyfish(db, 1)).toBe(0);
    expect(await db.select().from(votes)).toHaveLength(0);
    expect(await deleteJellyfish(db, 1)).toBe(false);
  });
});

describe("回の管理", () => {
  it("一覧は新しい順で、回ごとの票数を出す", async () => {
    const rows = await listElectionsForAdmin(db);
    expect(rows.map((r) => [r.slug, r.votes])).toEqual([
      ["e2", 1],
      ["e1", 1],
    ]);
  });

  it("期間が重なる回を見つける(端の1日だけでも重なり。自分自身は除ける)", async () => {
    expect((await findOverlappingElection(db, { startsOn: "2026-01-31", endsOn: "2026-02-10" }))?.slug).toBe("e1");
    expect((await findOverlappingElection(db, { startsOn: "2025-12-01", endsOn: "2026-12-31" }))?.slug).toBe("e1");
    expect(await findOverlappingElection(db, { startsOn: "2026-02-01", endsOn: "2026-05-31" })).toBeNull();
    expect(await findOverlappingElection(db, { startsOn: "2026-01-10", endsOn: "2026-02-10" }, 1)).toBeNull();
  });

  it("追加・更新できる", async () => {
    const id = await createElection(db, { slug: "e3", title: "第3回", startsOn: "2027-01-01", endsOn: "2027-01-31" });
    expect(await updateElection(db, id, { slug: "e3", title: "第3回(延長)", startsOn: "2027-01-01", endsOn: "2027-02-28" })).toBe(true);
    const rows = await listElectionsForAdmin(db);
    expect(rows[0]).toMatchObject({ slug: "e3", title: "第3回(延長)", endsOn: "2027-02-28", votes: 0 });
    expect(await updateElection(db, 9999, { slug: "x", title: "x", startsOn: "2027-01-01", endsOn: "2027-01-01" })).toBe(false);
  });
});

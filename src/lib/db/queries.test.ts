// @vitest-environment node
import { PGlite } from "@electric-sql/pglite";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { getRanking, getTotalVotes, withRanks } from "./queries";
import { SAMPLE_JELLYFISHES } from "./seed/sample";
import { elections, jellyfishes, votes } from "./schema";

/** 生成済みのマイグレーション SQL をそのまま流し込んだ、本物の Postgres(WASM)。 */
async function createTestDb() {
  const client = new PGlite();
  const dir = path.resolve(__dirname, "../../../drizzle");
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    for (const stmt of readFileSync(path.join(dir, file), "utf8").split("--> statement-breakpoint")) {
      if (stmt.trim()) await client.exec(stmt);
    }
  }
  return drizzle(client);
}

let db: Awaited<ReturnType<typeof createTestDb>>;
beforeEach(async () => {
  db = await createTestDb();
  await db.insert(elections).values([
    { slug: "e1", title: "第1回", startsOn: "2026-01-01", endsOn: "2026-01-31" },
    { slug: "e2", title: "第2回", startsOn: "2026-06-01", endsOn: "2026-06-30" },
  ]);
  await db.insert(jellyfishes).values([
    { slug: "a", name: "A", summary: "a", sortOrder: 1 },
    { slug: "b", name: "B", summary: "b", sortOrder: 2 },
    { slug: "c", name: "C", summary: "c", sortOrder: 3 },
    { slug: "d", name: "D", summary: "d", sortOrder: 4 },
  ]);
});

const vote = (jellyfishId: number, n: number, electionId = 1) =>
  db
    .insert(votes)
    .values(Array.from({ length: n }, (_, i) => ({ electionId, jellyfishId, voterHash: `h${i}` })));

describe("getRanking", () => {
  it("票数の多い順に並び、票ゼロのクラゲも含む", async () => {
    await vote(2, 3);
    await vote(1, 1);
    const ranking = await getRanking(db, 1);
    expect(ranking.map((r) => [r.slug, r.votes])).toEqual([
      ["b", 3],
      ["a", 1],
      ["c", 0],
      ["d", 0],
    ]);
  });

  it("同票は同順位(1,2,2,4)で、並びは sortOrder 順", async () => {
    await vote(1, 5);
    await vote(2, 2);
    await vote(3, 2);
    const ranking = await getRanking(db, 1);
    expect(ranking.map((r) => [r.slug, r.rank])).toEqual([
      ["a", 1],
      ["b", 2],
      ["c", 2],
      ["d", 4],
    ]);
  });

  it("limit=0 は0件(未指定=全件とは区別する)", async () => {
    await vote(1, 2);
    expect(await getRanking(db, 1, 0)).toEqual([]);
    expect(await getRanking(db, 1)).toHaveLength(4);
  });

  it("limit で上位だけ返す", async () => {
    await vote(3, 4);
    await vote(1, 2);
    const top2 = await getRanking(db, 1, 2);
    expect(top2.map((r) => r.slug)).toEqual(["c", "a"]);
  });
});

describe("回ごとの集計", () => {
  it("ランキングと総数は、指定した回の票だけを数える", async () => {
    await vote(1, 3, 1);
    await vote(2, 5, 2);
    expect((await getRanking(db, 1))[0]).toMatchObject({ slug: "a", votes: 3 });
    expect((await getRanking(db, 2))[0]).toMatchObject({ slug: "b", votes: 5 });
    expect(await getTotalVotes(db, 1)).toBe(3);
    expect(await getTotalVotes(db, 2)).toBe(5);
  });

  it("票が残っている回は消せない", async () => {
    await vote(1, 1, 1);
    await expect(db.delete(elections).where(eq(elections.id, 1))).rejects.toThrow();
  });

  it("存在しない回には投票できない(外部キー)", async () => {
    await expect(vote(1, 1, 999)).rejects.toThrow();
  });
});

describe("votes のテーブル", () => {
  it("voted_on は JST の日付で入る", async () => {
    // 挿入と期待値を同じトランザクションに入れる(now() は同一トランザクション内で固定)。
    // こうすると、JST の0時をまたいでもテストが不安定にならない。
    const { row, jstToday } = await db.transaction(async (tx) => {
      await tx.insert(votes).values({ electionId: 1, jellyfishId: 1, voterHash: "h" });
      const [row] = await tx.select().from(votes);
      const [{ jstToday }] = await tx.execute<{ jstToday: string }>(
        sql`select to_char((now() at time zone 'Asia/Tokyo')::date, 'YYYY-MM-DD') as "jstToday"`,
      ).then((r) => r.rows);
      return { row, jstToday };
    });
    expect(row.votedOn).toBe(jstToday);
  });

  it("クラゲを消すと、その票も消える(cascade)", async () => {
    await vote(1, 2);
    await db.delete(jellyfishes).where(eq(jellyfishes.id, 1));
    expect(await getTotalVotes(db, 1)).toBe(0);
  });

  it("存在しないクラゲには投票できない(外部キー)", async () => {
    await expect(vote(999, 1)).rejects.toThrow();
  });
});

describe("withRanks", () => {
  it("同票は同順位", () => {
    expect(withRanks([{ votes: 9 }, { votes: 9 }, { votes: 3 }]).map((r) => r.rank)).toEqual([1, 1, 3]);
  });
});

describe("シードのサンプル", () => {
  it("slug が重複せず、そのまま入る(2回入れても増えない)", async () => {
    const slugs = SAMPLE_JELLYFISHES.map((j) => j.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    const insert = () =>
      db.insert(jellyfishes).values(SAMPLE_JELLYFISHES).onConflictDoNothing({ target: jellyfishes.slug });
    await insert();
    await insert();
    const all = await db.select().from(jellyfishes);
    expect(all.filter((j) => slugs.includes(j.slug))).toHaveLength(slugs.length);
  });
});

import { and, asc, count, desc, eq, gte, lte, ne } from "drizzle-orm";
import type { Db } from "@/lib/db/queries";
import { elections, jellyfishes, votes, type Election, type Jellyfish, type NewElection, type NewJellyfish } from "@/lib/db/schema";

/** 管理画面(#13)で使う DB の読み書き。呼ぶ前にログインを確かめること。 */

export type AdminJellyfishRow = Pick<Jellyfish, "id" | "slug" | "name" | "taxClass" | "sortOrder" | "imageFile" | "color"> & {
  /** すべての回の票の合計 */
  votes: number;
};

export async function listJellyfishesForAdmin(db: Db): Promise<AdminJellyfishRow[]> {
  const voteCount = count(votes.id);
  return db
    .select({
      id: jellyfishes.id,
      slug: jellyfishes.slug,
      name: jellyfishes.name,
      taxClass: jellyfishes.taxClass,
      sortOrder: jellyfishes.sortOrder,
      imageFile: jellyfishes.imageFile,
      color: jellyfishes.color,
      votes: voteCount,
    })
    .from(jellyfishes)
    .leftJoin(votes, eq(votes.jellyfishId, jellyfishes.id))
    .groupBy(jellyfishes.id)
    .orderBy(asc(jellyfishes.sortOrder), asc(jellyfishes.id));
}

export async function getJellyfishById(db: Db, id: number): Promise<Jellyfish | null> {
  const [row] = await db.select().from(jellyfishes).where(eq(jellyfishes.id, id)).limit(1);
  return row ?? null;
}

/** そのクラゲに入っている票の数(すべての回)。削除の確認に使う */
export async function countVotesForJellyfish(db: Db, id: number): Promise<number> {
  const [row] = await db.select({ n: count() }).from(votes).where(eq(votes.jellyfishId, id));
  return row?.n ?? 0;
}

export async function createJellyfish(db: Db, value: NewJellyfish): Promise<number> {
  const [row] = await db.insert(jellyfishes).values(value).returning({ id: jellyfishes.id });
  return row.id;
}

/** 更新できたら true(そのクラゲが無ければ false) */
export async function updateJellyfish(db: Db, id: number, value: NewJellyfish): Promise<boolean> {
  const rows = await db.update(jellyfishes).set(value).where(eq(jellyfishes.id, id)).returning({ id: jellyfishes.id });
  return rows.length > 0;
}

/** クラゲを消す。入っていた票も一緒に消える(外部キーの on delete cascade) */
export async function deleteJellyfish(db: Db, id: number): Promise<boolean> {
  const rows = await db.delete(jellyfishes).where(eq(jellyfishes.id, id)).returning({ id: jellyfishes.id });
  return rows.length > 0;
}

export type AdminElectionRow = Election & { votes: number };

/** 回の一覧(新しい順)と、それぞれの票数 */
export async function listElectionsForAdmin(db: Db): Promise<AdminElectionRow[]> {
  const voteCount = count(votes.id);
  const rows = await db
    .select({ election: elections, votes: voteCount })
    .from(elections)
    .leftJoin(votes, eq(votes.electionId, elections.id))
    .groupBy(elections.id)
    .orderBy(desc(elections.startsOn), desc(elections.id));
  return rows.map((r) => ({ ...r.election, votes: r.votes }));
}

export async function getElectionById(db: Db, id: number): Promise<Election | null> {
  const [row] = await db.select().from(elections).where(eq(elections.id, id)).limit(1);
  return row ?? null;
}

/**
 * 期間が重なる回(自分自身は除く)。開催中の回は1つに決まってほしいので、重なりは保存させない。
 * 期間は開始日・終了日を含むので、端の1日が同じでも重なりとみなす。
 */
export async function findOverlappingElection(
  db: Db,
  period: { startsOn: string; endsOn: string },
  excludeId?: number,
): Promise<Election | null> {
  const overlap = and(lte(elections.startsOn, period.endsOn), gte(elections.endsOn, period.startsOn));
  const [row] = await db
    .select()
    .from(elections)
    .where(excludeId === undefined ? overlap : and(overlap, ne(elections.id, excludeId)))
    .orderBy(asc(elections.startsOn))
    .limit(1);
  return row ?? null;
}

export async function createElection(db: Db, value: NewElection): Promise<number> {
  const [row] = await db.insert(elections).values(value).returning({ id: elections.id });
  return row.id;
}

export async function updateElection(db: Db, id: number, value: NewElection): Promise<boolean> {
  const rows = await db.update(elections).set(value).where(eq(elections.id, id)).returning({ id: elections.id });
  return rows.length > 0;
}

/** 一意制約の違反(slug の重複など)か。ドライバによってエラーの形が違うので、原因もたどって見る */
export function isUniqueViolation(error: unknown): boolean {
  for (let e: unknown = error, depth = 0; e && depth < 5; depth++) {
    if (typeof e === "object" && "code" in e && (e as { code: unknown }).code === "23505") return true;
    e = typeof e === "object" && "cause" in e ? (e as { cause: unknown }).cause : undefined;
  }
  return false;
}

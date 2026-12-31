import { desc, eq } from "drizzle-orm";
import type { Db } from "@/lib/db/queries";
import { voteBlocks } from "@/lib/db/schema";

/** 投票を断る回線の管理。管理画面で足し引きし、投票のとき(`castVote`)に確かめる。 */

/** 1回の貼り付けで足せる件数 */
export const VOTE_BLOCK_BATCH_MAX = 500;
export const VOTE_BLOCK_NOTE_MAX = 40;

export type VoteBlockFields = { hashes: string; note: string };

export type VoteBlockParse =
  | { ok: true; hashes: string[]; note: string | null; values: VoteBlockFields }
  | { ok: false; errors: { hashes?: string; note?: string }; values: VoteBlockFields };

/**
 * 管理画面の入力を確かめる。ハッシュは、Neon の結果を貼り付けやすいように、改行・空白・カンマ・引用符で区切る。
 * 1つでも形が違えば、全部足さない(一部だけ入ると、漏れに気づきにくい)。
 */
export function parseVoteBlockForm(formData: FormData): VoteBlockParse {
  const text = (key: string) => {
    const v = formData.get(key);
    return typeof v === "string" ? v : "";
  };
  const values = { hashes: text("hashes"), note: text("note") };
  const hashes = [...new Set(values.hashes.toLowerCase().split(/[\s,"']+/).filter(Boolean))];
  const note = values.note.trim();
  const errors: { hashes?: string; note?: string } = {};
  if (hashes.length === 0) errors.hashes = "ハッシュを入力してください";
  else if (hashes.length > VOTE_BLOCK_BATCH_MAX) errors.hashes = `1回に足せるのは${VOTE_BLOCK_BATCH_MAX}件までです`;
  else {
    const invalid = hashes.filter((h) => !/^[0-9a-f]{64}$/.test(h)).length;
    if (invalid > 0) errors.hashes = `64文字のハッシュ(ip_hash)ではないものが ${invalid} 件あります`;
  }
  if (Array.from(note).length > VOTE_BLOCK_NOTE_MAX) errors.note = `${VOTE_BLOCK_NOTE_MAX}文字までにしてください`;
  if (errors.hashes || errors.note) return { ok: false, errors, values };
  return { ok: true, hashes, note: note || null, values };
}

export async function isVoteBlocked(db: Db, ipHash: string): Promise<boolean> {
  const [row] = await db.select({ id: voteBlocks.id }).from(voteBlocks).where(eq(voteBlocks.ipHash, ipHash)).limit(1);
  return Boolean(row);
}

/** まとめて足す。登録済みの回線はそのままにする */
export async function addVoteBlocks(db: Db, hashes: readonly string[], note: string | null): Promise<void> {
  if (hashes.length === 0) return;
  await db
    .insert(voteBlocks)
    .values(hashes.map((ipHash) => ({ ipHash, note })))
    .onConflictDoNothing();
}

export async function listVoteBlocks(db: Db) {
  return db.select().from(voteBlocks).orderBy(desc(voteBlocks.createdAt), desc(voteBlocks.id));
}

export async function removeVoteBlock(db: Db, id: number): Promise<void> {
  await db.delete(voteBlocks).where(eq(voteBlocks.id, id));
}

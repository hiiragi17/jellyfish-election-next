import { and, desc, eq, or } from "drizzle-orm";
import type { Db } from "@/lib/db/queries";
import { commentBlocks, comments, ngWords } from "@/lib/db/schema";
import { charCount, NG_WORD_MAX } from "./limits";

/**
 * コメントの荒らし対策(#80): NG ワードと、投稿者・回線のブロック。
 * どちらも管理画面で足し引きし、コメントを書くとき(`handleCommentPost`)に確かめる。
 */

/** ブロックの控えに残す、コメント本文の先頭の長さ(文字数) */
const BLOCK_NOTE_MAX = 40;

/**
 * 照合用に表記ゆれをならす: 全角/半角(NFKC)、大文字/小文字、カタカナ/ひらがな(踊り字「ヽヾ」も)をそろえ、
 * 空白・記号・見えない書式文字(ソフトハイフンやゼロ幅スペースなど)を取り除く
 * (「バ カ」「ば.か」のような、間に何かを挟む書き方も同じとみなす)。
 * 取り除いたあとで NFC をかけ直し、「ﾊ ﾞｶ」のように空白で離れていた濁点もくっつける。
 * 長音符「ー」は記号ではなく文字として残す。
 */
export function normalizeForMatch(s: string): string {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}\p{Cf}]/gu, "")
    .normalize("NFC")
    .replace(/[\u30a1-\u30f6\u30fd\u30fe]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
}

/** 本文やニックネームに、NG ワード(ならしたもの)のどれかが含まれるか */
export function containsNgWord(texts: readonly (string | null)[], normalizedWords: readonly string[]): boolean {
  if (normalizedWords.length === 0) return false;
  return texts.some((t) => {
    if (!t) return false;
    const n = normalizeForMatch(t);
    return normalizedWords.some((w) => w && n.includes(w));
  });
}

export type NgWordParse =
  | { ok: true; word: string; normalized: string }
  | { ok: false; error: string };

/** 管理画面の入力を確かめる */
export function parseNgWord(input: unknown): NgWordParse {
  const word = typeof input === "string" ? input.trim() : "";
  if (!word) return { ok: false, error: "言葉を入力してください" };
  if (charCount(word) > NG_WORD_MAX) return { ok: false, error: `${NG_WORD_MAX}文字までにしてください` };
  const normalized = normalizeForMatch(word);
  if (!normalized) return { ok: false, error: "記号や空白だけの言葉は登録できません" };
  return { ok: true, word, normalized };
}

export async function listNgWords(db: Db) {
  return db
    .select({ id: ngWords.id, word: ngWords.word, createdAt: ngWords.createdAt })
    .from(ngWords)
    .orderBy(ngWords.word);
}

/**
 * 照合用の一覧(ならしたものだけ)。
 * 保存してある normalized ではなく、登録した言葉をいまの規則でならし直して使う
 * (ならし方を直したとき、前に登録した言葉も登録し直さずに新しい規則で照合できるように)。
 */
export async function loadNgWordsForMatch(db: Db): Promise<string[]> {
  const rows = await db.select({ word: ngWords.word }).from(ngWords);
  return [...new Set(rows.map((r) => normalizeForMatch(r.word)).filter((w) => w.length > 0))];
}

/** 追加する。同じ言葉(ならして同じもの)がすでにあれば false */
export async function addNgWord(db: Db, word: string, normalized: string): Promise<boolean> {
  const rows = await db.insert(ngWords).values({ word, normalized }).onConflictDoNothing().returning({ id: ngWords.id });
  return rows.length > 0;
}

export async function removeNgWord(db: Db, id: number): Promise<boolean> {
  const rows = await db.delete(ngWords).where(eq(ngWords.id, id)).returning({ id: ngWords.id });
  return rows.length > 0;
}

export type BlockKind = "voter" | "ip";

/** この投稿者か回線がブロックされているか */
export async function isBlocked(db: Db, voterHash: string, ipHash: string): Promise<boolean> {
  const [row] = await db
    .select({ id: commentBlocks.id })
    .from(commentBlocks)
    .where(
      or(
        and(eq(commentBlocks.kind, "voter"), eq(commentBlocks.hash, voterHash)),
        and(eq(commentBlocks.kind, "ip"), eq(commentBlocks.hash, ipHash)),
      ),
    )
    .limit(1);
  return Boolean(row);
}

/**
 * コメントを書いた人(`voter`)か回線(`ip`)をブロックし、その人(回線)のコメントをまとめて消す。
 * 元のコメントがもう無ければ何もしない(null)。すでにブロック済みでも、残っているコメントは消す。
 * neon-http はトランザクションを使えないので、先にブロックしてから消す(間に書かれても、次の削除で消せる)。
 */
export async function blockCommentAuthor(
  db: Db,
  commentId: number,
  kind: BlockKind,
): Promise<{ deleted: number } | null> {
  const [c] = await db
    .select({ body: comments.body, voterHash: comments.voterHash, ipHash: comments.ipHash })
    .from(comments)
    .where(eq(comments.id, commentId))
    .limit(1);
  if (!c) return null;
  const hash = kind === "voter" ? c.voterHash : c.ipHash;
  const note = Array.from(c.body).slice(0, BLOCK_NOTE_MAX).join("");
  await db.insert(commentBlocks).values({ kind, hash, note }).onConflictDoNothing();
  const column = kind === "voter" ? comments.voterHash : comments.ipHash;
  const deleted = await db.delete(comments).where(eq(column, hash)).returning({ id: comments.id });
  return { deleted: deleted.length };
}

export async function listBlocks(db: Db) {
  return db
    .select({ id: commentBlocks.id, kind: commentBlocks.kind, note: commentBlocks.note, createdAt: commentBlocks.createdAt })
    .from(commentBlocks)
    .orderBy(desc(commentBlocks.createdAt), desc(commentBlocks.id));
}

export async function unblock(db: Db, id: number): Promise<boolean> {
  const rows = await db.delete(commentBlocks).where(eq(commentBlocks.id, id)).returning({ id: commentBlocks.id });
  return rows.length > 0;
}


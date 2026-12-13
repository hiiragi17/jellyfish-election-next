// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "@/lib/db/testing";
import { commentBlocks, comments, jellyfishes } from "@/lib/db/schema";
import { hashValue } from "@/lib/vote/hash";
import { VOTER_COOKIE } from "@/lib/vote/visitor";
import { postComment } from "./comments";
import { handleCommentPost } from "./handler";
import { NG_WORD_MAX } from "./limits";
import {
  addNgWord,
  blockCommentAuthor,
  containsNgWord,
  isBlocked,
  listBlocks,
  listNgWords,
  loadNgWordsForMatch,
  normalizeForMatch,
  parseNgWord,
  removeNgWord,
  unblock,
} from "./moderation";

let db: Awaited<ReturnType<typeof createTestDb>>;
const SECRET = "test-secret";

beforeEach(async () => {
  db = await createTestDb();
  await db.insert(jellyfishes).values([{ slug: "a", name: "A", summary: "a" }]);
});

describe("normalizeForMatch / containsNgWord", () => {
  it("全角/半角・大文字/小文字・カタカナ/ひらがな・空白と記号の違いをならす", () => {
    expect(normalizeForMatch("ＢＡＫＡ")).toBe("baka");
    expect(normalizeForMatch("バ カ")).toBe("ばか");
    expect(normalizeForMatch("ﾊﾞｶ")).toBe("ばか");
    expect(normalizeForMatch("ば.か!")).toBe("ばか");
    // 空白で離れた濁点はくっつけ、見えない書式文字は取り除く
    expect(normalizeForMatch("ﾊ ﾞｶ")).toBe("ばか");
    expect(normalizeForMatch("ば\u00adか")).toBe("ばか");
    expect(normalizeForMatch("ば\u200bか")).toBe("ばか");
    // 踊り字もひらがなにそろえる
    expect(normalizeForMatch("イスヾ")).toBe(normalizeForMatch("いすゞ"));
    // 長音符は文字として残す
    expect(normalizeForMatch("ブーブー")).toBe("ぶーぶー");
  });

  it("本文かニックネームのどちらかに含まれていれば当たる", () => {
    const words = [normalizeForMatch("バカ")];
    expect(containsNgWord(["お前 ば か だな", null], words)).toBe(true);
    expect(containsNgWord(["かわいい", "ＢＡＫＡ"], [normalizeForMatch("baka")])).toBe(true);
    expect(containsNgWord(["かわいい", null], words)).toBe(false);
    expect(containsNgWord(["ばか"], [])).toBe(false);
  });
});

describe("parseNgWord", () => {
  it("前後の空白を落とし、空・長すぎ・記号だけは受け付けない", () => {
    expect(parseNgWord("  バカ ")).toEqual({ ok: true, word: "バカ", normalized: "ばか" });
    expect(parseNgWord("").ok).toBe(false);
    expect(parseNgWord(null).ok).toBe(false);
    expect(parseNgWord("あ".repeat(NG_WORD_MAX + 1)).ok).toBe(false);
    expect(parseNgWord("!!! ...").ok).toBe(false);
  });
});

describe("NG ワードの保存", () => {
  it("足す・一覧・ならして同じものは重ねない・消す", async () => {
    expect(await addNgWord(db, "バカ", "ばか")).toBe(true);
    expect(await addNgWord(db, "ばか", "ばか")).toBe(false);
    const [w] = await listNgWords(db);
    expect(w.word).toBe("バカ");
    expect(await loadNgWordsForMatch(db)).toEqual(["ばか"]);
    expect(await removeNgWord(db, w.id)).toBe(true);
    expect(await listNgWords(db)).toEqual([]);
  });

  it("照合には、前の規則でならして保存した値ではなく、言葉をいまの規則でならし直して使う", async () => {
    // 見えない文字を取り除く前の規則で保存した、という想定
    await addNgWord(db, "ば\u00adか", "ば\u00adか");
    expect(await loadNgWordsForMatch(db)).toEqual(["ばか"]);
    expect(containsNgWord(["ﾊ ﾞｶ"], await loadNgWordsForMatch(db))).toBe(true);
  });
});

describe("ブロック", () => {
  async function write(voterHash: string, ipHash: string, body = "かわいい") {
    const r = await postComment(db, { jellyfishId: 1, nickname: null, body, voterHash, ipHash });
    if (!r.ok) throw new Error(r.reason);
    // 30秒の連投制限に当たらないよう、書いた時刻をずらす
    await db.update(comments).set({ createdAt: new Date(Date.now() - 60_000) });
    return r.id;
  }

  it("人をブロックすると、その人のコメントだけ消え、その人は書けなくなる", async () => {
    const target = await write("v1", "ip1", "荒らしの".repeat(20));
    await write("v1", "ip2");
    await write("v2", "ip1");
    expect(await blockCommentAuthor(db, target, "voter")).toEqual({ deleted: 2 });
    const rest = await db.select().from(comments);
    expect(rest.map((c) => c.voterHash)).toEqual(["v2"]);
    expect(await isBlocked(db, "v1", "ip9")).toBe(true);
    expect(await isBlocked(db, "v2", "ip1")).toBe(false);
    // 控えは本文の先頭 40 文字
    const [b] = await listBlocks(db);
    expect(b).toMatchObject({ kind: "voter" });
    expect(Array.from(b.note ?? "").length).toBe(40);
  });

  it("回線をブロックすると、その回線のコメントが消え、同じ回線の別の人も書けない", async () => {
    const target = await write("v1", "ip1");
    await write("v2", "ip1");
    await write("v3", "ip2");
    expect(await blockCommentAuthor(db, target, "ip")).toEqual({ deleted: 2 });
    expect(await isBlocked(db, "v9", "ip1")).toBe(true);
    expect(await isBlocked(db, "v3", "ip2")).toBe(false);
  });

  it("同じ人を二度ブロックしても1行で、残りのコメントは消す。コメントがもう無ければ何もしない。解除すると書ける", async () => {
    const a = await write("v1", "ip1");
    expect(await blockCommentAuthor(db, a, "voter")).toEqual({ deleted: 1 });
    // ブロックの前に書かれて残っていたもの(入口の確認のあとにブロックされた場合など)も、もう一度ブロックすれば消える
    const [b] = await db
      .insert(comments)
      .values({ jellyfishId: 1, body: "すり抜け", voterHash: "v1", ipHash: "ip2", voterSlot: 1, ipSlot: 1 })
      .returning();
    expect(await blockCommentAuthor(db, b.id, "voter")).toEqual({ deleted: 1 });
    expect(await blockCommentAuthor(db, b.id, "voter")).toBeNull();
    const rows = await db.select().from(commentBlocks);
    expect(rows).toHaveLength(1);
    expect(await unblock(db, rows[0].id)).toBe(true);
    expect(await isBlocked(db, "v1", "ip1")).toBe(false);
  });
});

describe("postComment とブロック", () => {
  it("入口の確認のあとにブロックされても、保存の時点でブロック中なら入らない", async () => {
    await db.insert(commentBlocks).values({ kind: "ip", hash: "ip1" });
    expect(await postComment(db, { jellyfishId: 1, nickname: null, body: "すき", voterHash: "v1", ipHash: "ip1" })).toEqual({
      ok: false,
      reason: "blocked",
    });
    await db.delete(commentBlocks);
    await db.insert(commentBlocks).values({ kind: "voter", hash: "v1" });
    expect(await postComment(db, { jellyfishId: 1, nickname: null, body: "すき", voterHash: "v1", ipHash: "ip2" })).toMatchObject({
      reason: "blocked",
    });
    expect(await db.select().from(comments)).toEqual([]);
  });
});

describe("handleCommentPost の荒らし対策", () => {
  const id = "11111111-1111-1111-1111-111111111111";
  const post = (body: unknown) =>
    new Request("http://localhost/api/comments", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": "203.0.113.5", cookie: `${VOTER_COOKIE}=${id}` },
      body: JSON.stringify(body),
    });
  const deps = () => ({ db, secret: SECRET });

  it("NG ワードを含む本文・ニックネームは 400 ng_word で、保存しない", async () => {
    await addNgWord(db, "バカ", "ばか");
    for (const payload of [
      { jellyfishId: 1, body: "ば か みたい" },
      { jellyfishId: 1, body: "かわいい", nickname: "ﾊﾞｶ" },
    ]) {
      const res = await handleCommentPost(post(payload), deps());
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error: "ng_word" });
    }
    expect(await db.select().from(comments)).toEqual([]);
  });

  it("ブロック中の人・回線からは 403 blocked で、保存しない", async () => {
    await db.insert(commentBlocks).values({ kind: "voter", hash: hashValue(SECRET, "voter", id) });
    let res = await handleCommentPost(post({ jellyfishId: 1, body: "すき" }), deps());
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: "blocked" });

    await db.delete(commentBlocks);
    await db.insert(commentBlocks).values({ kind: "ip", hash: hashValue(SECRET, "ip", "203.0.113.5") });
    res = await handleCommentPost(post({ jellyfishId: 1, body: "すき" }), deps());
    expect(res.status).toBe(403);
    expect(await db.select().from(comments)).toEqual([]);

    await db.delete(commentBlocks);
    res = await handleCommentPost(post({ jellyfishId: 1, body: "すき" }), deps());
    expect(res.status).toBe(201);
  });
});

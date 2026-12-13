// @vitest-environment node
import { eq, sql, type SQL } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";
import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "@/lib/db/testing";
import { comments, jellyfishes } from "@/lib/db/schema";
import { hashValue } from "@/lib/vote/hash";
import { VOTER_COOKIE } from "@/lib/vote/visitor";
import {
  BODY_MAX,
  deleteComment,
  formatCommentDate,
  IP_HOURLY_CAP,
  listComments,
  listCommentsForAdmin,
  NICKNAME_MAX,
  parseCommentInput,
  postComment,
  VOTER_DAILY_CAP,
} from "./comments";
import { handleCommentPost } from "./handler";

let db: Awaited<ReturnType<typeof createTestDb>>;
const SECRET = "test-secret";

beforeEach(async () => {
  db = await createTestDb();
  await db.insert(jellyfishes).values([
    { slug: "a", name: "A", summary: "a" },
    { slug: "b", name: "B", summary: "b" },
  ]);
});

const by = (voterHash: string, ipHash = "ip1") => ({ voterHash, ipHash });
const input = (body = "かわいい", jellyfishId = 1, nickname: string | null = null) => ({ jellyfishId, nickname, body });

/** 30秒の制限に引っかからないように、書いた日時を過去にずらす(1日・1時間の枠の区切りは動かさない) */
async function age(seconds: number) {
  await db.execute(sql`update comments set created_at = created_at - ${seconds} * interval '1 second'`);
}

/** これまでのコメントを、前の日・前の1時間の枠に書いたことにする */
async function moveToPreviousPeriod() {
  await db.execute(
    sql`update comments set posted_on = posted_on - 1, posted_hour = posted_hour - interval '1 hour', created_at = created_at - interval '1 day'`,
  );
}

describe("parseCommentInput", () => {
  it("前後の空白を落とし、空のニックネームは null にする", () => {
    expect(parseCommentInput({ jellyfishId: 1, nickname: "  ", body: "  ふわふわ  " })).toEqual({
      ok: true,
      value: { jellyfishId: 1, nickname: null, body: "ふわふわ" },
    });
  });

  it("改行は3つ以上を2つにまとめ、制御文字や見えない文字は取り除く。ニックネームは1行にする", () => {
    const r = parseCommentInput({ jellyfishId: 1, nickname: "クラゲ\n好き", body: "a\r\n\n\n\nb\u0007​c" });
    expect(r).toEqual({ ok: true, value: { jellyfishId: 1, nickname: "クラゲ 好き", body: "a\n\nbc" } });
  });

  it("本文が空・長すぎる、ニックネームが長すぎる、クラゲの id が正の整数でない、は断る", () => {
    expect(parseCommentInput({ jellyfishId: 1, body: " \n " })).toEqual({ ok: false, error: "empty_body" });
    expect(parseCommentInput({ jellyfishId: 1, body: "あ".repeat(BODY_MAX + 1) })).toEqual({ ok: false, error: "body_too_long" });
    expect(parseCommentInput({ jellyfishId: 1, body: "x", nickname: "な".repeat(NICKNAME_MAX + 1) })).toEqual({
      ok: false,
      error: "nickname_too_long",
    });
    for (const jellyfishId of [0, -1, 1.5, 2147483648, "1", null, undefined]) {
      expect(parseCommentInput({ jellyfishId, body: "x" })).toEqual({ ok: false, error: "invalid_jellyfish" });
    }
    expect(parseCommentInput(null)).toEqual({ ok: false, error: "invalid_jellyfish" });
  });

  it("文字数は、絵文字を1文字として数える", () => {
    expect(parseCommentInput({ jellyfishId: 1, body: "🪼".repeat(BODY_MAX) }).ok).toBe(true);
  });

  it("URL らしいものは、本文でもニックネームでも断る", () => {
    for (const body of ["見て https://example.com", "www.example.com", "example.jp まで"]) {
      expect(parseCommentInput({ jellyfishId: 1, body })).toEqual({ ok: false, error: "has_link" });
    }
    expect(parseCommentInput({ jellyfishId: 1, body: "x", nickname: "shop.com" })).toEqual({ ok: false, error: "has_link" });
    // 句点や小数は URL 扱いしない
    expect(parseCommentInput({ jellyfishId: 1, body: "傘は2.5cm。かわいい。" }).ok).toBe(true);
  });
});

describe("postComment", () => {
  it("保存でき、同じ人は30秒あけないと書けない(別の人は書ける)", async () => {
    expect(await postComment(db, { ...input(), ...by("v1") })).toMatchObject({ ok: true });
    expect(await postComment(db, { ...input(), ...by("v1") })).toEqual({ ok: false, reason: "too_fast" });
    expect(await postComment(db, { ...input(), ...by("v2") })).toMatchObject({ ok: true });
    await age(31);
    expect(await postComment(db, { ...input(), ...by("v1") })).toMatchObject({ ok: true });
  });

  it("同じ人は1日に決まった件数まで", async () => {
    for (let i = 0; i < VOTER_DAILY_CAP; i++) {
      expect((await postComment(db, { ...input(), ...by("v1", `ip${i}`) })).ok).toBe(true);
      await age(31);
    }
    expect(await postComment(db, { ...input(), ...by("v1", "ip-new") })).toEqual({ ok: false, reason: "daily_limit" });
    await moveToPreviousPeriod();
    expect((await postComment(db, { ...input(), ...by("v1", "ip-new") })).ok).toBe(true);
  });

  it("同じ IP からは1時間に決まった件数まで(Cookie を変えても止まる)", async () => {
    for (let i = 0; i < IP_HOURLY_CAP; i++) {
      expect((await postComment(db, { ...input(), ...by(`v${i}`) })).ok).toBe(true);
    }
    expect(await postComment(db, { ...input(), ...by("v-new") })).toEqual({ ok: false, reason: "ip_limit" });
    expect((await postComment(db, { ...input(), ...by("v-new", "ip2") })).ok).toBe(true);
    await moveToPreviousPeriod();
    expect((await postComment(db, { ...input(), ...by("v-next") })).ok).toBe(true);
  });

  /**
   * 取り合いに負けた状況を作る。最初の `losses` 回の INSERT は実行せず、代わりに別の人が同じ IP の空き枠を
   * 1つ埋めたことにして、何も入らなかった結果を返す(同時に届いて、相手が先にコミットした場合と同じ)。
   */
  function losingDb(losses: number, onLoss?: (lost: number) => Promise<void>) {
    const dialect = new PgDialect();
    let lost = 0;
    let rival = 0;
    return new Proxy(db, {
      get(target, prop, receiver) {
        if (prop !== "execute") return Reflect.get(target, prop, receiver);
        return async (query: SQL) => {
          if (lost < losses && dialect.sqlToQuery(query).sql.includes("insert into comments")) {
            lost++;
            const [{ n }] = await target
              .select({ n: sql<number>`count(*)::int` })
              .from(comments)
              .where(sql`posted_hour = date_trunc('hour', now())`);
            await target.insert(comments).values({ ...input(), ...by(`rival${rival++}`), voterSlot: 1, ipSlot: n + 1 });
            await onLoss?.(lost);
            return { rows: [] };
          }
          return target.execute(query);
        };
      },
    });
  }

  it("取り合いに何度負けても、空き枠があれば書ける", async () => {
    const losses = IP_HOURLY_CAP - 1;
    expect(await postComment(losingDb(losses), { ...input(), ...by("me") })).toMatchObject({ ok: true });
    expect(await db.$count(comments)).toBe(IP_HOURLY_CAP);
  });

  it("負けているあいだに毎時0分をまたいでも、新しい1時間に空き枠があれば書ける", async () => {
    const before = IP_HOURLY_CAP - 1;
    // 19回負けたところで時刻が変わり(それまでの行を前の1時間に移す)、新しい1時間でもさらに19回負ける
    const lossy = losingDb(before * 2, async (lost) => {
      if (lost === before) await moveToPreviousPeriod();
    });
    expect(await postComment(lossy, { ...input(), ...by("me") })).toMatchObject({ ok: true });
  });

  it("負けているあいだに枠が埋まったら、その理由で断る", async () => {
    expect(await postComment(losingDb(IP_HOURLY_CAP), { ...input(), ...by("me") })).toEqual({
      ok: false,
      reason: "ip_limit",
    });
    expect(await db.$count(comments)).toBe(IP_HOURLY_CAP);
  });

  it("同時にたくさん届いても、上限を超えては入らない(枠を使う)", async () => {
    const results = await Promise.all(
      Array.from({ length: IP_HOURLY_CAP + 5 }, (_, i) => postComment(db, { ...input(), ...by(`v${i}`) })),
    );
    expect(results.filter((r) => r.ok)).toHaveLength(IP_HOURLY_CAP);
    expect(results.filter((r) => !r.ok)).toEqual(Array(5).fill({ ok: false, reason: "ip_limit" }));
    const slots = await db.select({ ipSlot: comments.ipSlot }).from(comments);
    expect(new Set(slots.map((s) => s.ipSlot)).size).toBe(IP_HOURLY_CAP);
  });
});

describe("listComments / listCommentsForAdmin / deleteComment", () => {
  it("クラゲごとに新しい順で返し、件数は上限で切っても全体を数える。ハッシュは返さない", async () => {
    for (const [i, body] of ["1つめ", "2つめ", "3つめ"].entries()) {
      await postComment(db, { ...input(body, 1, i === 0 ? "ぽよ" : null), ...by(`v${i}`) });
      await age(60);
    }
    await postComment(db, { ...input("Bへ", 2), ...by("v9") });

    const { items, total } = await listComments(db, 1, 2);
    expect(total).toBe(3);
    expect(items.map((c) => c.body)).toEqual(["3つめ", "2つめ"]);
    expect(Object.keys(items[0]).sort()).toEqual(["body", "createdAt", "id", "nickname"]);

    const admin = await listCommentsForAdmin(db);
    expect(admin.map((c) => [c.jellyfishName, c.body])).toEqual([
      ["B", "Bへ"],
      ["A", "3つめ"],
      ["A", "2つめ"],
      ["A", "1つめ"],
    ]);
    expect(admin[3]).toMatchObject({ nickname: "ぽよ", jellyfishSlug: "a" });

    expect(await deleteComment(db, admin[0].id)).toBe(true);
    expect(await deleteComment(db, admin[0].id)).toBe(false);
    expect(await db.$count(comments)).toBe(3);
  });

  it("クラゲを消すと、そのクラゲのコメントも消える", async () => {
    await postComment(db, { ...input("A", 1), ...by("v1") });
    await postComment(db, { ...input("B", 2), ...by("v2") });
    await db.delete(jellyfishes).where(eq(jellyfishes.id, 1));
    expect((await listCommentsForAdmin(db)).map((c) => c.body)).toEqual(["B"]);
  });
});

describe("handleCommentPost", () => {
  const deps = () => ({ db, secret: SECRET });
  const post = (body: unknown, headers: Record<string, string> = {}) =>
    new Request("http://localhost/api/comments", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": "203.0.113.5", ...headers },
      body: JSON.stringify(body),
    });

  it("書けたら 201 と Cookie。保存するのはハッシュで、生の ID・IP は持たない", async () => {
    const id = "11111111-1111-1111-1111-111111111111";
    const res = await handleCommentPost(post({ jellyfishId: 1, body: "すき" }, { cookie: `${VOTER_COOKIE}=${id}` }), deps());
    expect(res.status).toBe(201);
    expect(res.headers.get("set-cookie")).toContain(`${VOTER_COOKIE}=${id}`);
    const [row] = await db.select().from(comments);
    expect(row).toMatchObject({
      jellyfishId: 1,
      body: "すき",
      nickname: null,
      voterHash: hashValue(SECRET, "voter", id),
      ipHash: hashValue(SECRET, "ip", "203.0.113.5"),
    });
  });

  it("JSON でない送信は 415、中身が正しくなければ 400、クラゲがなければ 404", async () => {
    const form = new Request("http://localhost/api/comments", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: "jellyfishId=1&body=x",
    });
    expect((await handleCommentPost(form, deps())).status).toBe(415);
    // プリフライトなしで送れる偽装の Content-Type も弾く(他サイトから投稿させない)
    const spoofed = new Request("http://localhost/api/comments", {
      method: "POST",
      headers: { "content-type": "text/plain; application/json" },
      body: JSON.stringify({ jellyfishId: 1, body: "こんにちは" }),
    });
    expect((await handleCommentPost(spoofed, deps())).status).toBe(415);
    // パラメータ付き・大文字でも本物の JSON は 415 にならない(本文が空なので 400 で止まり、保存はされない)
    const withCharset = post({ jellyfishId: 1, body: "" }, { "content-type": "Application/JSON; charset=utf-8" });
    expect((await handleCommentPost(withCharset, deps())).status).toBe(400);
    // serial の範囲を超える id は、DB に聞く前に 400
    const huge = await handleCommentPost(post({ jellyfishId: 2147483648, body: "x" }), deps());
    expect(huge.status).toBe(400);
    expect(await huge.json()).toEqual({ error: "invalid_jellyfish" });
    const bad = await handleCommentPost(post({ jellyfishId: 1, body: "" }), deps());
    expect(bad.status).toBe(400);
    expect(await bad.json()).toEqual({ error: "empty_body" });
    const broken = new Request("http://localhost/api/comments", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{",
    });
    expect((await handleCommentPost(broken, deps())).status).toBe(400);
    expect((await handleCommentPost(post({ jellyfishId: 99, body: "x" }), deps())).status).toBe(404);
    expect(await db.$count(comments)).toBe(0);
  });

  it("連投は 429 と理由を返す", async () => {
    const cookie = `${VOTER_COOKIE}=11111111-1111-1111-1111-111111111111`;
    expect((await handleCommentPost(post({ jellyfishId: 1, body: "1" }, { cookie }), deps())).status).toBe(201);
    const res = await handleCommentPost(post({ jellyfishId: 1, body: "2" }, { cookie }), deps());
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ error: "too_fast" });
  });
});

describe("formatCommentDate", () => {
  it("日本時間で年月日と時刻を出す", () => {
    expect(formatCommentDate(new Date("2026-12-11T15:05:00Z"))).toBe("2026/12/12 00:05");
  });
});

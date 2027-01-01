// @vitest-environment node
import { sql, type SQL } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDb } from "@/lib/db/testing";
import { getActiveElection } from "@/lib/db/queries";
import { elections, jellyfishes, votes } from "@/lib/db/schema";
import { addVoteBlocks, parseVoteBlockForm } from "./blocks";
import { castVote, DAILY_VOTES, getRemainingVotes, IP_BURST_CAP, IP_DAILY_CAP } from "./cast";
import { handleVoteGet, handleVotePost, VOTER_COOKIE } from "./handler";
import { hashValue } from "./hash";

let db: Awaited<ReturnType<typeof createTestDb>>;
const SECRET = "test-secret";

beforeEach(async () => {
  db = await createTestDb();
  await db.insert(elections).values([
    { slug: "now", title: "開催中", startsOn: "2000-01-01", endsOn: "2999-12-31" },
    { slug: "other", title: "別の回", startsOn: "2000-01-01", endsOn: "2999-12-31" },
  ]);
  await db.insert(jellyfishes).values([
    { slug: "a", name: "A", summary: "a" },
    { slug: "b", name: "B", summary: "b" },
  ]);
});

const who = (voter: string, ip = "ip1", electionId = 1) => ({ electionId, voterHash: voter, ipHash: ip });

describe("hashValue", () => {
  it("同じ入力は同じ、秘密鍵や種類が違えば別のハッシュ。元の値は含まない", () => {
    const h = hashValue(SECRET, "ip", "203.0.113.5");
    expect(h).toBe(hashValue(SECRET, "ip", "203.0.113.5"));
    expect(h).not.toBe(hashValue("other", "ip", "203.0.113.5"));
    expect(h).not.toBe(hashValue(SECRET, "voter", "203.0.113.5"));
    expect(h).not.toContain("203.0.113.5");
    expect(h).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe("castVote", () => {
  it("1日3票まで入り、4票目は daily_limit。残り票数が減っていく", async () => {
    const results = [];
    for (let i = 0; i < DAILY_VOTES + 1; i++) results.push(await castVote(db, { ...who("v1"), jellyfishId: 1 }));
    expect(results.map((r) => r.ok)).toEqual([true, true, true, false]);
    expect(results.map((r) => r.remaining)).toEqual([2, 1, 0, 0]);
    expect(results[3]).toMatchObject({ ok: false, reason: "daily_limit" });
    expect(await db.$count(votes)).toBe(3);
  });

  it("別の投票者(別の Cookie)は、それぞれ3票入れられる", async () => {
    for (let i = 0; i < DAILY_VOTES; i++) await castVote(db, { ...who("v1"), jellyfishId: 1 });
    expect(await castVote(db, { ...who("v2"), jellyfishId: 2 })).toEqual({ ok: true, remaining: 2 });
  });

  it("昨日(JST)の票は数えない", async () => {
    await db
      .insert(votes)
      .values(
        Array.from({ length: 3 }, (_, i) => ({
          ...who("v1"),
          jellyfishId: 1,
          votedOn: "2000-01-01",
          voterSlot: i + 1,
          ipSlot: i + 1,
        })),
      );
    expect(await getRemainingVotes(db, { electionId: 1, voterHash: "v1" })).toBe(3);
    expect(await castVote(db, { ...who("v1"), jellyfishId: 1 })).toEqual({ ok: true, remaining: 2 });
  });

  it("別の回の票は数えない", async () => {
    for (let i = 0; i < 3; i++) await castVote(db, { ...who("v1", "ip1", 2), jellyfishId: 1 });
    expect(await castVote(db, { ...who("v1", "ip1", 1), jellyfishId: 1 })).toEqual({ ok: true, remaining: 2 });
  });

  it("同じ IP から直近1分に入れすぎると too_fast(Cookie を変えても止まる)", async () => {
    for (let i = 0; i < IP_BURST_CAP; i++) {
      expect((await castVote(db, { ...who(`v${i}`), jellyfishId: 1 })).ok).toBe(true);
    }
    expect(await castVote(db, { ...who("v-new"), jellyfishId: 1 })).toMatchObject({ ok: false, reason: "too_fast" });
    // 別の IP なら入る
    expect((await castVote(db, { ...who("v-new", "ip2"), jellyfishId: 1 })).ok).toBe(true);
  });

  it("同じ IP の1日の上限を超えると ip_limit(Cookie を消して繰り返す不正の歯止め)", async () => {
    const hourAgo = new Date(Date.now() - 60 * 60 * 1000);
    await db
      .insert(votes)
      .values(
        Array.from({ length: IP_DAILY_CAP }, (_, i) => ({
          ...who(`old${i}`),
          jellyfishId: 1,
          createdAt: hourAgo,
          voterSlot: 1,
          ipSlot: i + 1,
        })),
      );
    // voted_on は JST の今日。createdAt だけ1時間前にしたので、burst には引っかからない
    expect(await castVote(db, { ...who("fresh"), jellyfishId: 1 })).toMatchObject({ ok: false, reason: "ip_limit" });
  });
});

describe("同時に届いても上限を超えない", () => {
  it("同じ投票者の6件を同時に送っても、入るのは3票", async () => {
    const results = await Promise.all(
      Array.from({ length: 6 }, () => castVote(db, { ...who("v1", "ip-many"), jellyfishId: 1 })),
    );
    expect(results.filter((r) => r.ok)).toHaveLength(DAILY_VOTES);
    expect(await db.$count(votes)).toBe(DAILY_VOTES);
  });

  it("DB 自身が、同じ枠の二重使用を拒否する(同時実行で両方が空きと判定しても、片方は入らない)", async () => {
    const row = { ...who("v1"), jellyfishId: 1, voterSlot: 1, ipSlot: 1 };
    await db.insert(votes).values(row);
    // 同じ投票者・同じ日・同じ枠(別の IP でも)
    await expect(db.insert(votes).values({ ...row, ipHash: "ip-x", ipSlot: 1 })).rejects.toThrow();
    // 同じ IP・同じ日・同じ枠(別の投票者でも)
    await expect(db.insert(votes).values({ ...row, voterHash: "v-x", voterSlot: 1 })).rejects.toThrow();
  });

  it("空き枠の判定は、すでに使われた枠を飛ばして次の枠を使う", async () => {
    await db.insert(votes).values({ ...who("v1", "ip-other"), jellyfishId: 1, voterSlot: 1, ipSlot: 1 });
    expect(await castVote(db, { ...who("v1", "ip-mine"), jellyfishId: 1 })).toEqual({ ok: true, remaining: 1 });
    expect((await db.select().from(votes)).map((v) => v.voterSlot).sort()).toEqual([1, 2]);
  });

  it("枠の競合で1回弾かれても(どの上限にも当たっていなければ)入れ直す", async () => {
    // 競合で INSERT が0行になった状況を、最初の1回だけ空の結果を返して再現する
    const original = db.execute.bind(db);
    let calls = 0;
    vi.spyOn(db, "execute").mockImplementation(((query: Parameters<typeof original>[0]) => {
      calls += 1;
      return calls === 1 ? Promise.resolve({ rows: [] }) : original(query);
    }) as typeof db.execute);
    const result = await castVote(db, { ...who("v1"), jellyfishId: 1 });
    expect(result).toEqual({ ok: true, remaining: 2 });
    expect(await db.$count(votes)).toBe(1);
  });
});

describe("枠の取り合いに負け続けたとき", () => {
  /**
   * 取り合いに負けた状況を作る。最初の `losses` 回の INSERT は実行せず、代わりに別の人が同じ IP の
   * その日の空き枠を1つ埋めたことにして、何も入らなかった結果を返す(同時に届いて、相手が先にコミットした場合と同じ)。
   * 相手の票は2分前のことにして、直近1分の連打の制限には数えない(IP の1日の枠だけを埋める)。
   */
  function loseRaces(losses: number, onLoss?: (lost: number) => Promise<void>) {
    const dialect = new PgDialect();
    const original = db.execute.bind(db);
    let lost = 0;
    vi.spyOn(db, "execute").mockImplementation((async (query: SQL) => {
      if (lost < losses && dialect.sqlToQuery(query).sql.includes("insert into votes")) {
        lost += 1;
        const [{ n }] = await db
          .select({ n: sql<number>`count(*)::int` })
          .from(votes)
          .where(sql`ip_hash = 'ip1' and voted_on = (now() AT TIME ZONE 'Asia/Tokyo')::date`);
        await db.insert(votes).values({
          ...who(`rival${lost}`),
          jellyfishId: 2,
          voterSlot: 1,
          ipSlot: n + 1,
          createdAt: new Date(Date.now() - 2 * 60 * 1000),
        });
        await onLoss?.(lost);
        return { rows: [] };
      }
      return original(query);
    }) as typeof db.execute);
  }

  it("何度負けても、IP の枠が空いていれば入る", async () => {
    loseRaces(IP_DAILY_CAP - 1);
    expect(await castVote(db, { ...who("me"), jellyfishId: 1 })).toEqual({ ok: true, remaining: DAILY_VOTES - 1 });
    expect(await db.$count(votes)).toBe(IP_DAILY_CAP);
  });

  it("負けているあいだに日付が変わっても、新しい日に空きがあれば入る", async () => {
    const before = IP_DAILY_CAP - 1;
    // 29回負けたところで日付が変わり(それまでの票を前の日に移す)、新しい日でもさらに29回負ける
    loseRaces(before * 2, async (lost) => {
      if (lost === before) await db.execute(sql`update votes set voted_on = voted_on - 1`);
    });
    expect((await castVote(db, { ...who("me"), jellyfishId: 1 })).ok).toBe(true);
  });

  it("負けているあいだに IP の枠が埋まったら ip_limit で断る", async () => {
    loseRaces(IP_DAILY_CAP);
    expect(await castVote(db, { ...who("me"), jellyfishId: 1 })).toMatchObject({ ok: false, reason: "ip_limit" });
    expect(await db.$count(votes)).toBe(IP_DAILY_CAP);
  });
});

describe("getActiveElection", () => {
  it("期間内の回を返し、期間外だけなら null", async () => {
    expect((await getActiveElection(db))?.slug).toBe("other"); // 開始日が同じなら id が新しいほう
    await db.execute(sql`update elections set ends_on = '2000-12-31'`);
    expect(await getActiveElection(db)).toBeNull();
  });
});

const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("http://localhost/api/vote", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": "203.0.113.5, 10.0.0.1", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

const cookieOf = (res: Response) => /jf-voter=([0-9a-f-]{36})/.exec(res.headers.get("set-cookie") ?? "")?.[1];

describe("POST /api/vote", () => {
  const deps = () => ({ db, secret: SECRET });

  it("投票でき、Cookie が発行され、同じ Cookie なら残りが減る", async () => {
    const first = await handleVotePost(post({ jellyfishId: 1 }), deps());
    expect(first.status).toBe(201);
    expect(await first.json()).toEqual({ remaining: 2 });
    const id = cookieOf(first);
    expect(id).toBeTruthy();
    expect(first.headers.get("set-cookie")).toMatch(/HttpOnly/);

    const second = await handleVotePost(post({ jellyfishId: 2 }, { cookie: `${VOTER_COOKIE}=${id}` }), deps());
    expect(await second.json()).toEqual({ remaining: 1 });
    expect(cookieOf(second)).toBe(id);
  });

  it("4票目は 403 で、残り 0", async () => {
    const cookie = `${VOTER_COOKIE}=11111111-1111-1111-1111-111111111111`;
    for (let i = 0; i < 3; i++) await handleVotePost(post({ jellyfishId: 1 }, { cookie }), deps());
    const res = await handleVotePost(post({ jellyfishId: 1 }, { cookie }), deps());
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: "daily_limit", remaining: 0 });
  });

  it("生の IP も Cookie ID も DB に残らない", async () => {
    const res = await handleVotePost(post({ jellyfishId: 1 }), deps());
    const id = cookieOf(res)!;
    const [row] = await db.select().from(votes);
    expect(JSON.stringify(row)).not.toContain("203.0.113.5");
    expect(JSON.stringify(row)).not.toContain(id);
    expect(row.ipHash).toBe(hashValue(SECRET, "ip", "203.0.113.5"));
    expect(row.voterHash).toBe(hashValue(SECRET, "voter", id));
  });

  it("不正な入力を弾く(415 / 400 / 404)", async () => {
    expect((await handleVotePost(post({ jellyfishId: 1 }, { "content-type": "text/plain" }), deps())).status).toBe(415);
    // プリフライトなしで送れる偽装の Content-Type も弾く
    const spoofed = post({ jellyfishId: 1 }, { "content-type": "text/plain; application/json" });
    expect((await handleVotePost(spoofed, deps())).status).toBe(415);
    for (const bad of ["{", "null", { jellyfishId: "1" }, { jellyfishId: 0 }, { jellyfishId: 1.5 }, { jellyfishId: 2147483648 }, {}]) {
      expect((await handleVotePost(post(bad), deps())).status).toBe(400);
    }
    expect((await handleVotePost(post({ jellyfishId: 999 }), deps())).status).toBe(404);
    expect(await db.$count(votes)).toBe(0);
  });

  it("開催中の回がなければ 503", async () => {
    await db.execute(sql`update elections set ends_on = '2000-12-31'`);
    expect((await handleVotePost(post({ jellyfishId: 1 }), deps())).status).toBe(503);
  });

  it("形の合わない Cookie は捨てて、新しい ID を発行する", async () => {
    const res = await handleVotePost(post({ jellyfishId: 1 }, { cookie: `${VOTER_COOKIE}=../../etc` }), deps());
    expect(cookieOf(res)).toBeTruthy();
  });
});

describe("GET /api/vote", () => {
  it("今日の残り票数を返す", async () => {
    const posted = await handleVotePost(post({ jellyfishId: 1 }), { db, secret: SECRET });
    const id = cookieOf(posted);
    const res = await handleVoteGet(
      new Request("http://localhost/api/vote", { headers: { cookie: `${VOTER_COOKIE}=${id}` } }),
      { db, secret: SECRET },
    );
    expect(await res.json()).toEqual({ remaining: 2 });
  });
});

describe("投票のブロック", () => {
  it("ブロック中の回線は ip_limit になり、票が入らない。ほかの回線は入る", async () => {
    await addVoteBlocks(db, ["ip1"], null);
    expect(await castVote(db, { ...who("v1"), jellyfishId: 1 })).toEqual({ ok: false, reason: "ip_limit", remaining: 3 });
    expect(await db.$count(votes)).toBe(0);
    expect((await castVote(db, { ...who("v1", "ip2"), jellyfishId: 1 })).ok).toBe(true);
  });

  it("確かめたあと、票を入れる前にブロックされても、票は入らない", async () => {
    const original = db.execute.bind(db);
    let blocked = false;
    vi.spyOn(db, "execute").mockImplementation((async (query: Parameters<typeof original>[0]) => {
      // 最初の INSERT の直前に、管理画面でブロックされたことにする
      if (!blocked) {
        blocked = true;
        await addVoteBlocks(db, ["ip1"], null);
      }
      return original(query);
    }) as unknown as typeof db.execute);
    expect(await castVote(db, { ...who("v1"), jellyfishId: 1 })).toEqual({ ok: false, reason: "ip_limit", remaining: 3 });
    expect(await db.$count(votes)).toBe(0);
  });

  it("3票を使い切った人には、ブロック中でもふつうと同じ daily_limit を返す", async () => {
    for (let i = 0; i < DAILY_VOTES; i++) await castVote(db, { ...who("v1"), jellyfishId: 1 });
    await addVoteBlocks(db, ["ip1"], null);
    expect(await castVote(db, { ...who("v1"), jellyfishId: 1 })).toEqual({ ok: false, reason: "daily_limit", remaining: 0 });
  });

  it("同じ回線を何度足しても、エラーにならない", async () => {
    await addVoteBlocks(db, ["ip1"], null);
    await expect(addVoteBlocks(db, ["ip1", "ip2"], "控え")).resolves.toBeUndefined();
  });

  it("貼り付けは区切りと大文字をならし、重複をまとめる", () => {
    const form = new FormData();
    form.set("hashes", `"${"A".repeat(64)}",\n${"a".repeat(64)}\t${"b".repeat(64)}\r\n`);
    expect(parseVoteBlockForm(form)).toMatchObject({ ok: true, hashes: ["a".repeat(64), "b".repeat(64)], note: null });
    form.set("hashes", " ");
    expect(parseVoteBlockForm(form)).toMatchObject({ ok: false });
  });
});

describe("ボット対策", () => {
  const post = (verifyHuman: (token: unknown) => Promise<boolean>) =>
    handleVotePost(
      new Request("http://localhost/api/vote", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jellyfishId: 1, turnstileToken: "t" }),
      }),
      { db, secret: SECRET, verifyHuman },
    );

  it("確認に通らなければ 403 で、票は入らない", async () => {
    const res = await post(async () => false);
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: "bot_check" });
    expect(await db.$count(votes)).toBe(0);
  });

  it("送られたトークンを確かめて、通れば入る", async () => {
    const verify = vi.fn(async () => true);
    expect((await post(verify)).status).toBe(201);
    expect(verify).toHaveBeenCalledWith("t");
    expect(await db.$count(votes)).toBe(1);
  });
});

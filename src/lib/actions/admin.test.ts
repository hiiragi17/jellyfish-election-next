// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDb } from "@/lib/db/testing";
import { comments, elections, jellyfishes, votes } from "@/lib/db/schema";
import { ADMIN_COOKIE, createSessionToken } from "@/lib/admin/session";
import { updateTag } from "next/cache";

let db: Awaited<ReturnType<typeof createTestDb>>;
const jar = new Map<string, { value: string; options?: Record<string, unknown> }>();

vi.mock("@/lib/db", () => ({ getDb: () => db }));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)!.value } : undefined),
    set: (name: string, value: string, options?: Record<string, unknown>) => jar.set(name, { value, options }),
  }),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));

import { login, logout, removeComment, removeJellyfish, saveElection, saveJellyfish } from "./admin";

const config = { password: "correct horse battery", secret: "s".repeat(32) };

beforeEach(async () => {
  vi.stubEnv("ADMIN_PASSWORD", config.password);
  vi.stubEnv("SESSION_SECRET", config.secret);
  jar.clear();
  db = await createTestDb();
  await db.insert(elections).values({ slug: "e1", title: "第1回", startsOn: "2026-01-01", endsOn: "2026-01-31" });
  await db.insert(jellyfishes).values({ slug: "mizu", name: "ミズクラゲ", summary: "s" });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

function fd(values: Record<string, string>): FormData {
  const f = new FormData();
  for (const [k, v] of Object.entries(values)) f.set(k, v);
  return f;
}
function signIn() {
  jar.set(ADMIN_COOKIE, { value: createSessionToken(config, Date.now()).token });
}
const jellyfish = { slug: "kabuto", name: "カブトクラゲ", summary: "光る", color: "#7ee8e0", sortOrder: "5" };

describe("login / logout", () => {
  it("パスワードが違えば少し待たせてからエラーを返し、Cookie は渡さない", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    let settled = false;
    const pending = login({}, fd({ password: "wrong password" })).finally(() => (settled = true));
    await vi.advanceTimersByTimeAsync(900);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(100);
    expect(await pending).toEqual({ error: "パスワードが違います。" });
    expect(jar.has(ADMIN_COOKIE)).toBe(false);
  });

  it("正しければ /admin だけに届く HttpOnly の Cookie を渡して、管理画面へ送る", async () => {
    await expect(login({}, fd({ password: config.password }))).rejects.toThrow("REDIRECT:/admin");
    const c = jar.get(ADMIN_COOKIE)!;
    expect(c.value).toMatch(/^\d+\./);
    expect(c.options).toMatchObject({ httpOnly: true, secure: true, sameSite: "strict", path: "/admin" });
  });

  it("設定がなければログインさせない", async () => {
    vi.stubEnv("ADMIN_PASSWORD", "");
    expect((await login({}, fd({ password: "" }))).error).toContain("設定");
  });

  it("ログアウトで Cookie を消す", async () => {
    signIn();
    await expect(logout()).rejects.toThrow("REDIRECT:/admin/login");
    expect(jar.get(ADMIN_COOKIE)).toMatchObject({ value: "", options: { maxAge: 0 } });
  });
});

describe("ログインしていないとき", () => {
  it("保存・削除はどれもログイン画面へ送り、DB は変えない", async () => {
    await expect(saveJellyfish(null, {}, fd(jellyfish))).rejects.toThrow("REDIRECT:/admin/login");
    await expect(removeJellyfish(1)).rejects.toThrow("REDIRECT:/admin/login");
    await expect(saveElection(null, {}, fd({ slug: "e2", title: "x", startsOn: "2027-01-01", endsOn: "2027-01-02" }))).rejects.toThrow(
      "REDIRECT:/admin/login",
    );
    expect(await db.select().from(jellyfishes)).toHaveLength(1);
    expect(await db.select().from(elections)).toHaveLength(1);
  });
});

describe("クラゲの保存・削除", () => {
  beforeEach(signIn);

  it("追加して一覧へ戻る", async () => {
    await expect(saveJellyfish(null, {}, fd(jellyfish))).rejects.toThrow("REDIRECT:/admin?done=created");
    const rows = await db.select().from(jellyfishes);
    expect(rows.map((r) => r.slug).sort()).toEqual(["kabuto", "mizu"]);
  });

  it("入力の誤りや URL 名の重複は、エラーと入力を返して保存しない", async () => {
    const invalid = await saveJellyfish(null, {}, fd({ ...jellyfish, name: "" }));
    expect(invalid.errors?.name).toBeDefined();
    expect(invalid.values?.slug).toBe("kabuto");
    const dup = await saveJellyfish(null, {}, fd({ ...jellyfish, slug: "mizu" }));
    expect(dup.errors?.slug).toContain("ほかのクラゲ");
    expect(await db.select().from(jellyfishes)).toHaveLength(1);
  });

  it("更新できる。見つからないクラゲはお知らせを返す", async () => {
    await expect(saveJellyfish(1, {}, fd({ ...jellyfish, slug: "mizu", name: "ミズ" }))).rejects.toThrow("REDIRECT:/admin?done=updated");
    expect((await db.select().from(jellyfishes))[0].name).toBe("ミズ");
    expect((await saveJellyfish(99, {}, fd(jellyfish))).message).toContain("見つかりません");
  });

  it("削除すると票も消える", async () => {
    await db.insert(votes).values({ electionId: 1, jellyfishId: 1, voterHash: "v", ipHash: "i", voterSlot: 1, ipSlot: 1 });
    await expect(removeJellyfish(1)).rejects.toThrow("REDIRECT:/admin?done=deleted");
    expect(await db.select().from(jellyfishes)).toHaveLength(0);
    expect(await db.select().from(votes)).toHaveLength(0);
  });
});

describe("回の保存", () => {
  beforeEach(signIn);

  it("追加・更新して一覧へ戻る", async () => {
    await expect(saveElection(null, {}, fd({ slug: "e2", title: "第2回", startsOn: "2026-06-01", endsOn: "2026-06-30" }))).rejects.toThrow(
      "REDIRECT:/admin/elections?done=created",
    );
    // 自分自身とは重ならない扱いで、期間を延ばせる
    await expect(saveElection(1, {}, fd({ slug: "e1", title: "第1回", startsOn: "2026-01-01", endsOn: "2026-02-15" }))).rejects.toThrow(
      "REDIRECT:/admin/elections?done=updated",
    );
    expect((await db.select().from(elections)).find((e) => e.id === 1)?.endsOn).toBe("2026-02-15");
  });

  it("ほかの回と期間が重なる・URL 名が重なるときは保存しない", async () => {
    const overlap = await saveElection(null, {}, fd({ slug: "e2", title: "第2回", startsOn: "2026-01-20", endsOn: "2026-02-10" }));
    expect(overlap.errors?.startsOn).toContain("第1回");
    const dup = await saveElection(null, {}, fd({ slug: "e1", title: "第2回", startsOn: "2027-01-01", endsOn: "2027-01-31" }));
    expect(dup.errors?.slug).toContain("ほかの回");
    expect(await db.select().from(elections)).toHaveLength(1);
  });
});

describe("コメントの削除(#11)", () => {
  const comment = { jellyfishId: 1, body: "荒らし", voterHash: "v", ipHash: "i", voterSlot: 1, ipSlot: 1 };

  it("ログインしていなければ消さずにログイン画面へ送る", async () => {
    const [row] = await db.insert(comments).values(comment).returning();
    await expect(removeComment(row.id)).rejects.toThrow("REDIRECT:/admin/login");
    expect(await db.$count(comments)).toBe(1);
  });

  it("ログインしていれば消して一覧へ戻る。もう消えていても一覧へ戻るだけ", async () => {
    signIn();
    const [row, other] = await db.insert(comments).values([comment, { ...comment, body: "ふつう", voterSlot: 2, ipSlot: 2 }]).returning();
    await expect(removeComment(row.id)).rejects.toThrow("REDIRECT:/admin/comments?done=deleted");
    await expect(removeComment(row.id)).rejects.toThrow("REDIRECT:/admin/comments?done=deleted");
    expect((await db.select().from(comments)).map((c) => c.id)).toEqual([other.id]);
  });
});

describe("公開ページのキャッシュ(#68)", () => {
  beforeEach(() => {
    vi.mocked(updateTag).mockClear();
  });
  const tags = () => vi.mocked(updateTag).mock.calls.map(([t]) => t);

  it("ログインしていなければ捨てない", async () => {
    await expect(removeJellyfish(1)).rejects.toThrow("REDIRECT:/admin/login");
    await expect(removeComment(1)).rejects.toThrow("REDIRECT:/admin/login");
    expect(tags()).toEqual([]);
  });

  it("保存・削除できたら、関係するタグを捨てる", async () => {
    signIn();
    await expect(saveJellyfish(null, {}, fd(jellyfish))).rejects.toThrow("REDIRECT:");
    expect(tags()).toEqual(["jellyfish"]);
    vi.mocked(updateTag).mockClear();
    await expect(removeJellyfish(1)).rejects.toThrow("REDIRECT:");
    expect(tags().sort()).toEqual(["comments", "jellyfish", "votes"]);
    vi.mocked(updateTag).mockClear();
    await expect(removeComment(1)).rejects.toThrow("REDIRECT:");
    expect(tags()).toEqual(["comments"]);
    vi.mocked(updateTag).mockClear();
    await expect(saveElection(null, {}, fd({ slug: "e2", title: "第2回", startsOn: "2026-06-01", endsOn: "2026-06-30" }))).rejects.toThrow(
      "REDIRECT:",
    );
    expect(tags()).toEqual(["elections"]);
  });

  it("保存できなかったときは捨てない", async () => {
    signIn();
    await saveJellyfish(null, {}, fd({ ...jellyfish, slug: "mizu" }));
    await saveElection(null, {}, fd({ slug: "e2", title: "第2回", startsOn: "2026-01-20", endsOn: "2026-02-10" }));
    expect(tags()).toEqual([]);
  });
});

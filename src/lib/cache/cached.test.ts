// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { revalidateTag } from "next/cache";
import { cachedLoader, reviveCreatedAt, type CacheFn } from "./cached";
import { expireOnCreated } from "./invalidate";

/** unstable_cache の代わり。引数ごとに1回だけ読み、Next と同じく JSON にして持つ。投げたときは持たない */
function memoryCache() {
  const store = new Map<string, string>();
  const calls: { keyParts: string[]; tags: string[]; revalidate: number }[] = [];
  const cacheFn: CacheFn = (fn, keyParts, options) => {
    calls.push({ keyParts, ...options });
    return async (...args) => {
      const key = JSON.stringify([keyParts, args]);
      if (!store.has(key)) store.set(key, JSON.stringify(await fn(...args)));
      return JSON.parse(store.get(key)!);
    };
  };
  return { cacheFn, calls, clear: () => store.clear() };
}

describe("cachedLoader", () => {
  it("同じ引数なら DB を読み直さない。引数が違えば別に読む", async () => {
    const { cacheFn, calls } = memoryCache();
    const load = vi.fn(async (slug: string) => ({ status: "ok", slug }));
    const get = cachedLoader(load, ["page"], { revalidate: 60, tags: ["votes"] }, cacheFn);
    expect(await get("a")).toEqual({ status: "ok", slug: "a" });
    expect(await get("a")).toEqual({ status: "ok", slug: "a" });
    expect(await get("b")).toEqual({ status: "ok", slug: "b" });
    expect(load).toHaveBeenCalledTimes(2);
    expect(calls).toEqual([{ keyParts: ["page"], tags: ["votes"], revalidate: 60 }]);
  });

  it("読めなかった結果は返すがキャッシュしない(DB が戻ったら、次から読める)", async () => {
    const { cacheFn } = memoryCache();
    const load = vi
      .fn<() => Promise<{ status: string }>>()
      .mockResolvedValueOnce({ status: "unavailable" })
      .mockResolvedValue({ status: "ok" });
    const get = cachedLoader(load, ["page"], { revalidate: 60, tags: [], isFailure: (r) => r.status === "unavailable" }, cacheFn);
    expect(await get()).toEqual({ status: "unavailable" });
    expect(await get()).toEqual({ status: "ok" });
    expect(await get()).toEqual({ status: "ok" });
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("読み取りの例外は、そのまま投げる", async () => {
    const { cacheFn } = memoryCache();
    const get = cachedLoader(async () => Promise.reject(new Error("down")), ["page"], { revalidate: 60, tags: [] }, cacheFn);
    await expect(get()).rejects.toThrow("down");
  });

  it("キャッシュで文字列になった createdAt を Date に戻す", async () => {
    const { cacheFn } = memoryCache();
    const at = new Date("2026-05-01T03:04:05.000Z");
    const get = cachedLoader(
      async () => ({ items: [{ id: 1, createdAt: at, body: "createdAt" }], jellyfish: { createdAt: at } }),
      ["comments"],
      { revalidate: 60, tags: [], revive: reviveCreatedAt },
      cacheFn,
    );
    await get();
    const cached = await get();
    expect(cached.items[0].createdAt).toEqual(at);
    expect(cached.items[0].createdAt).toBeInstanceOf(Date);
    expect(cached.items[0].body).toBe("createdAt");
    expect(cached.jellyfish.createdAt).toBeInstanceOf(Date);
  });
});

describe("reviveCreatedAt", () => {
  it("createdAt 以外の文字列や、もともと Date の値は変えない", () => {
    const at = new Date(0);
    expect(reviveCreatedAt({ startsOn: "2026-01-01", createdAt: at, n: null, list: [1, "x"] })).toEqual({
      startsOn: "2026-01-01",
      createdAt: at,
      n: null,
      list: [1, "x"],
    });
  });
});

describe("expireOnCreated", () => {
  it("201 のときだけ、タグをすぐ期限切れにする", () => {
    vi.mocked(revalidateTag).mockClear();
    const ok = new Response(null, { status: 201 });
    expect(expireOnCreated(ok, ["votes"])).toBe(ok);
    expect(vi.mocked(revalidateTag).mock.calls).toEqual([["votes", { expire: 0 }]]);
    for (const status of [400, 409, 415, 429, 500]) expireOnCreated(new Response(null, { status }), ["votes"]);
    expect(revalidateTag).toHaveBeenCalledTimes(1);
  });
});

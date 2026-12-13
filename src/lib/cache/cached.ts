import { unstable_cache } from "next/cache";

/** `unstable_cache` と同じ形。テストでは、メモリに持つだけの偽物に差し替える。 */
export type CacheFn = <A extends unknown[], R>(
  fn: (...args: A) => Promise<R>,
  keyParts: string[],
  options: { revalidate: number; tags: string[] },
) => (...args: A) => Promise<R>;

/**
 * キャッシュから戻った値の `createdAt`(文字列になっている)を `Date` に戻す。入れ子の中も直す。
 * キャッシュを通らなかった値(もともと `Date`)は、そのまま返す。
 */
export function reviveCreatedAt<T>(value: T): T {
  if (Array.isArray(value)) return value.map(reviveCreatedAt) as T;
  if (value === null || typeof value !== "object" || value instanceof Date) return value;
  const out: Record<string, unknown> = {};
  for (const [key, v] of Object.entries(value)) {
    out[key] = key === "createdAt" && typeof v === "string" ? new Date(v) : reviveCreatedAt(v);
  }
  return out as T;
}

/** 読めなかったことを表す結果。キャッシュには入れない(入れると、DB が戻っても数十秒エラーのまま出てしまう)。 */
class NotCached<R> extends Error {
  constructor(readonly result: R) {
    super("not cached");
  }
}

/**
 * 読み取りを、決めた秒数だけキャッシュする(#68)。期限が切れても、次の訪問者には古い結果をすぐ返し、
 * 裏で読み直す。なので、Neon がスリープしていても、訪問者が目覚めを待つことはほとんどない。
 *
 * - `isFailure` が true になる結果(DB に繋がらなかったときなど)はキャッシュせず、そのまま返す。
 * - キャッシュの中身は JSON になるので、`Date` は文字列で戻ってくる。戻すときは `revive` で直す。
 */
export function cachedLoader<A extends unknown[], R>(
  load: (...args: A) => Promise<R>,
  keyParts: string[],
  options: {
    revalidate: number;
    tags: string[];
    isFailure?: (result: R) => boolean;
    revive?: (cached: R) => R;
  },
  cacheFn: CacheFn = unstable_cache as CacheFn,
): (...args: A) => Promise<R> {
  const { isFailure, revive, revalidate, tags } = options;
  const cached = cacheFn(
    async (...args: A) => {
      const result = await load(...args);
      if (isFailure?.(result)) throw new NotCached(result);
      return result;
    },
    keyParts,
    { revalidate, tags },
  );
  return async (...args: A) => {
    try {
      const result = await cached(...args);
      return revive ? revive(result) : result;
    } catch (error) {
      if (error instanceof NotCached) return error.result as R;
      throw error;
    }
  };
}

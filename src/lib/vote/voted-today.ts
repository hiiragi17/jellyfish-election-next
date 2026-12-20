/**
 * 「きょう、どのクラゲに何票入れたか」を、ブラウザの localStorage に覚えておく(#139)。
 * 票そのものはサーバーが数えている。ここは「再読み込みしても、きょう入れたクラゲが分かる」ための目安で、
 * 別の端末・別のブラウザには引き継がれない。使えない環境(プライベートモードなど)では、何も覚えないだけで、投票は普通にできる。
 *
 * クライアントの部品から読むので、DB に触るモジュール(`@/lib/election/period` など)は import しない。
 */

const KEY = "jf-voted-today";
const JST = 9 * 60 * 60 * 1000;

/** クラゲの id → きょう入れた票数 */
export type VotedToday = Record<number, number>;

type Store = Pick<Storage, "getItem" | "setItem"> | null;

/** JST の日付(YYYY-MM-DD)。日付が変わる(JST 0:00)と、覚えていた票は捨てる。 */
export function jstDay(nowMs: number): string {
  return new Date(nowMs + JST).toISOString().slice(0, 10);
}

function isCounts(value: unknown): value is VotedToday {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.values(value).every((n) => Number.isInteger(n) && (n as number) > 0)
  );
}

/** きょうの分だけ読む。読めない・古い・壊れているときは空。 */
export function loadVotedToday(store: Store, nowMs: number): VotedToday {
  try {
    const raw = store?.getItem(KEY);
    if (!raw) return {};
    const data = JSON.parse(raw) as { day?: unknown; counts?: unknown };
    if (data.day !== jstDay(nowMs) || !isCounts(data.counts)) return {};
    return data.counts;
  } catch {
    return {};
  }
}

/** 1票ぶん足して保存し、新しい一覧を返す。保存できなかったときも、返す値は足したもの(ただし、画面の印は保存した値から読むので、出ない)。 */
export function addVotedToday(store: Store, nowMs: number, jellyfishId: number): VotedToday {
  const next = { ...loadVotedToday(store, nowMs) };
  next[jellyfishId] = (next[jellyfishId] ?? 0) + 1;
  try {
    store?.setItem(KEY, JSON.stringify({ day: jstDay(nowMs), counts: next }));
  } catch {
    // 容量いっぱい・保存禁止など。印が出ないだけ
  }
  return next;
}

/** `window.localStorage` を取る。アクセスするだけで例外になる環境があるので、包む。 */
export function browserStore(): Store {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * React の `useSyncExternalStore` に渡すストア。スナップショットは「きょうの分の JSON 文字列」(同じ中身なら同じ文字列なので、
 * 余計な再描画にならない)。サーバーの描画では空(`{}`)で、ブラウザで読み直す。
 */
const listeners = new Set<() => void>();

export const votedTodayStore = {
  subscribe(onChange: () => void) {
    listeners.add(onChange);
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY || e.key === null) onChange();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(onChange);
      window.removeEventListener("storage", onStorage);
    };
  },
  getSnapshot(): string {
    return JSON.stringify(loadVotedToday(browserStore(), Date.now()));
  },
  getServerSnapshot(): string {
    return "{}";
  },
  /** 1票入れた。保存して、購読している画面に知らせる。 */
  add(jellyfishId: number) {
    addVotedToday(browserStore(), Date.now(), jellyfishId);
    this.notify();
  },
  /** 日付が変わったかもしれないとき、読み直させる。 */
  notify() {
    for (const l of listeners) l();
  },
};

/**
 * 「きょう、どのクラゲに何票入れたか」を、ブラウザの localStorage に覚えておく(#139)。
 * 票そのものはサーバーが数えている。ここは「再読み込みしても、きょう入れたクラゲが分かる」ための目安で、
 * 別の端末・別のブラウザには引き継がれない。使えない環境(プライベートモードなど)では、何も覚えないだけで、投票は普通にできる。
 *
 * 保存のしかた: 1票ごとに、別々のキー(`jf-voted:<JST の日付>:<クラゲの id>:<一意な文字列>`)を1つ足す。
 * 数は、きょうの日付のキーを数えて出す。既存の値を読んで書き換えることがないので、複数のタブが同時に投票しても、
 * お互いの記録を上書きしない(読み取り→書き込みの競合がない)。日付が前のキーは、見つけしだい消す(長く残さない)。
 *
 * クライアントの部品から読むので、DB に触るモジュール(`@/lib/election/period` など)は import しない。
 */

const PREFIX = "jf-voted:";
const KEY_PATTERN = /^jf-voted:(\d{4}-\d{2}-\d{2}):(\d+):[\w-]+$/;
const JST = 9 * 60 * 60 * 1000;

/** 次の JST 0:00 までのミリ秒(JST は UTC+9 で、夏時間はない)。 */
export function msUntilNextJstMidnight(nowMs: number): number {
  const DAY = 24 * 60 * 60 * 1000;
  return (Math.floor((nowMs + JST) / DAY) + 1) * DAY - JST - nowMs;
}

/** クラゲの id → きょう入れた票数 */
export type VotedToday = Record<number, number>;

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem" | "key" | "length"> | null;

/** JST の日付(YYYY-MM-DD)。日付が変わる(JST 0:00)と、前の日の記録は、きょうの分に数えない。 */
export function jstDay(nowMs: number): string {
  return new Date(nowMs + JST).toISOString().slice(0, 10);
}

/** このモジュールが作ったキーだけを集める。 */
function votedKeys(store: Store): string[] {
  const keys: string[] = [];
  if (!store) return keys;
  for (let i = 0; i < store.length; i++) {
    const key = store.key(i);
    if (key?.startsWith(PREFIX)) keys.push(key);
  }
  return keys;
}

/** きょうの分だけ数える。読めない・古い・壊れているキーは、数えない。 */
export function loadVotedToday(store: Store, nowMs: number): VotedToday {
  const counts: VotedToday = {};
  try {
    const today = jstDay(nowMs);
    for (const key of votedKeys(store)) {
      const m = KEY_PATTERN.exec(key);
      if (!m || m[1] !== today) continue;
      const id = Number(m[2]);
      counts[id] = (counts[id] ?? 0) + 1;
    }
  } catch {
    return {};
  }
  return counts;
}

/**
 * きょうより前の日付・形の違うキーを消す。
 * 「きょうと違う」ではなく「きょうより前」だけを消す: 0:00 の直前に取った「きょう」で、別のタブが 0:00 のあとに書いた新しい日のキーを、消してしまわないため。
 */
export function purgeStaleVotes(store: Store, nowMs: number): void {
  try {
    const today = jstDay(nowMs);
    for (const key of votedKeys(store)) {
      const m = KEY_PATTERN.exec(key);
      // YYYY-MM-DD は、文字列の比較が、日付の前後と同じになる
      if (!m || m[1] < today) store?.removeItem(key);
    }
  } catch {
    // 消せなくても、数えるときに無視するだけ
  }
}

function nonce(): string {
  try {
    return globalThis.crypto.randomUUID();
  } catch {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  }
}

/** 1票ぶんのキーを足す。`day` は、リクエストを送った時点の JST の日付。 */
export function addVotedToday(store: Store, day: string, jellyfishId: number): void {
  try {
    store?.setItem(`${PREFIX}${day}:${jellyfishId}:${nonce()}`, "1");
  } catch {
    // 容量いっぱい・保存禁止など。印が出ないだけ
  }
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

/**
 * 購読している画面がある間だけ、日付が変わったとき(次の JST 0:00)と、開いたままのタブに戻ったときに、
 * 前の日の記録を消して、読み直させる。ストアの側で持つので、投票ページに限らず、
 * 印だけを出しているページ(トップ・開票結果)でも、日付をまたいだら、前の日の印が消える。
 */
function startWatchingDay(): () => void {
  let timer: ReturnType<typeof setTimeout>;
  const arm = () => {
    timer = setTimeout(() => {
      votedTodayStore.notify();
      arm();
    }, msUntilNextJstMidnight(Date.now()) + 1000);
  };
  const onVisible = () => {
    if (document.visibilityState === "visible") votedTodayStore.notify();
  };
  document.addEventListener("visibilitychange", onVisible);
  arm();
  return () => {
    document.removeEventListener("visibilitychange", onVisible);
    clearTimeout(timer);
  };
}
let stopWatchingDay: (() => void) | null = null;

export const votedTodayStore = {
  subscribe(onChange: () => void) {
    listeners.add(onChange);
    if (listeners.size === 1) stopWatchingDay = startWatchingDay();
    // 開いたとき、前の日の記録を消す
    purgeStaleVotes(browserStore(), Date.now());
    // 別のタブの投票も、storage イベントで知る
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key.startsWith(PREFIX)) onChange();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(onChange);
      if (listeners.size === 0) {
        stopWatchingDay?.();
        stopWatchingDay = null;
      }
      window.removeEventListener("storage", onStorage);
    };
  },
  getSnapshot(): string {
    return JSON.stringify(loadVotedToday(browserStore(), Date.now()));
  },
  getServerSnapshot(): string {
    return "{}";
  },
  /** いまの JST の日付。リクエストを送る前に取っておき、`add` に渡す(応答が日付をまたいで届いても、送った日の票として数える)。 */
  today(): string {
    return jstDay(Date.now());
  },
  /** 1票入れた。保存して、購読している画面に知らせる。 */
  add(jellyfishId: number, day: string) {
    addVotedToday(browserStore(), day, jellyfishId);
    this.notify();
  },
  /** 日付が変わったかもしれないとき、前の日の記録を消して、読み直させる。 */
  notify() {
    purgeStaleVotes(browserStore(), Date.now());
    for (const l of listeners) l();
  },
};

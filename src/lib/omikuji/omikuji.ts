/**
 * クラゲおみくじ。引いた結果は端末の localStorage にだけ持ち、同じ年(JST)は同じ結果を出す(サーバーへは送らない)。
 * クライアントの部品から読むので、DB に触るモジュールは import しない。
 */
import { jstDay, msUntilNextJstMidnight } from "@/lib/vote/voted-today";

export const OMIKUJI_STORAGE_KEY = "jellyfish-election:omikuji";

/** 正月の遊びなので、凶は入れない。 */
export const FORTUNES = [
  { rank: "大吉", message: "追い風ならぬ、追い潮の一年。気になっていたことに、ふわっと手を伸ばしてみよう。" },
  { rank: "中吉", message: "流れに乗れる一年。力を抜いたときほど、いい出会いがありそう。" },
  { rank: "小吉", message: "小さな泡のような幸せが、こまめに浮かんでくる一年。見つけたら味わって。" },
  { rank: "吉", message: "ゆっくり漂うのが正解の一年。あせらなくても、ちゃんと前に進んでいるよ。" },
  { rank: "末吉", message: "じわじわ上向く一年。秋ごろには、思ったより遠くまで泳いでいるはず。" },
] as const;

export type Draw = { year: string; slug: string; fortune: number };

/** JST の今年。 */
export function jstYear(nowMs: number): string {
  return jstDay(nowMs).slice(0, 4);
}

/** 相棒と運勢を、それぞれ同じ確率で選ぶ。`slugs` は 1 件以上。 */
export function draw(slugs: readonly string[], year: string, random: () => number = Math.random): Draw {
  return { year, slug: slugs[Math.floor(random() * slugs.length)], fortune: Math.floor(random() * FORTUNES.length) };
}

/** 保存の文字列を読む。壊れた値・別の年・いないクラゲは null(引き直せる)。 */
export function parseDraw(raw: string | null, year: string, slugs: readonly string[]): Draw | null {
  if (raw === null) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof data !== "object" || data === null) return null;
  const { year: y, slug, fortune } = data as { year?: unknown; slug?: unknown; fortune?: unknown };
  if (y !== year || typeof slug !== "string" || !slugs.includes(slug)) return null;
  if (typeof fortune !== "number" || !Number.isInteger(fortune) || !FORTUNES[fortune]) return null;
  return { year, slug, fortune };
}

// 書き込めない環境(プライベートモード・容量いっぱい等)でも結果が出るように、この画面の間はメモリに持つ。
// 古い保存が読める場合があるので、書き込みに失敗した結果は、保存より優先する
let unsaved: string | null = null;
const listeners = new Set<() => void>();

export const omikujiStore = {
  subscribe(onChange: () => void) {
    listeners.add(onChange);
    // 別のタブで引いた結果も反映する。あとから保存されたものがあれば、保存できなかった結果は捨てる
    const onStorage = (e: StorageEvent) => {
      if (e.key !== null && e.key !== OMIKUJI_STORAGE_KEY) return;
      unsaved = null;
      onChange();
    };
    window.addEventListener("storage", onStorage);
    // 開いたまま年が明けたら、前の年の結果を下げる。日付が変わるときと、タブに戻ったときに読み直す
    let timer: ReturnType<typeof setTimeout>;
    const arm = () => {
      timer = setTimeout(() => {
        onChange();
        arm();
      }, msUntilNextJstMidnight(Date.now()) + 1000);
    };
    arm();
    document.addEventListener("visibilitychange", onChange);
    return () => {
      listeners.delete(onChange);
      clearTimeout(timer);
      window.removeEventListener("storage", onStorage);
      document.removeEventListener("visibilitychange", onChange);
    };
  },
  getSnapshot(): string | null {
    if (unsaved !== null) return unsaved;
    try {
      return window.localStorage.getItem(OMIKUJI_STORAGE_KEY);
    } catch {
      return null;
    }
  },
  /** 今年の結果がまだなければ保存する。別のウィンドウが先に引いていたら、上書きせずにそちらを出す。 */
  save(result: Draw, slugs: readonly string[]) {
    if (parseDraw(this.getSnapshot(), result.year, slugs)) {
      for (const l of listeners) l();
      return;
    }
    const raw = JSON.stringify(result);
    try {
      window.localStorage.setItem(OMIKUJI_STORAGE_KEY, raw);
      unsaved = null;
    } catch {
      unsaved = raw;
    }
    for (const l of listeners) l();
  },
};

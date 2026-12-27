/**
 * クラゲおみくじ。引いた結果は端末の localStorage にだけ持ち、同じ年(JST)は同じ結果を出す(サーバーへは送らない)。
 * クライアントの部品から読むので、DB に触るモジュールは import しない。
 */
import { jstDay } from "@/lib/vote/voted-today";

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

// 保存できない環境(プライベートモード等)でも結果が出るように、この画面の間はメモリにも持つ
let memory: string | null = null;
const listeners = new Set<() => void>();

export const omikujiStore = {
  subscribe(onChange: () => void) {
    listeners.add(onChange);
    // 別のタブで引いた結果も反映する
    window.addEventListener("storage", onChange);
    return () => {
      listeners.delete(onChange);
      window.removeEventListener("storage", onChange);
    };
  },
  getSnapshot(): string | null {
    try {
      return window.localStorage.getItem(OMIKUJI_STORAGE_KEY) ?? memory;
    } catch {
      return memory;
    }
  },
  save(result: Draw) {
    memory = JSON.stringify(result);
    try {
      window.localStorage.setItem(OMIKUJI_STORAGE_KEY, memory);
    } catch {
      // 保存できなくても、メモリの結果は出る
    }
    for (const l of listeners) l();
  },
};

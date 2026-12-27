/**
 * クラゲおみくじ。引くたびに選び直し、結果はどこにも保存しない。
 * クライアントの部品から読むので、DB に触るモジュールは import しない。
 */
import { jstDay } from "@/lib/vote/voted-today";

/** 正月の遊びなので、凶は入れない。 */
export const FORTUNES = [
  { rank: "大吉", message: "追い風ならぬ、追い潮の一年。気になっていたことに、ふわっと手を伸ばしてみよう。" },
  { rank: "中吉", message: "流れに乗れる一年。力を抜いたときほど、いい出会いがありそう。" },
  { rank: "小吉", message: "小さな泡のような幸せが、こまめに浮かんでくる一年。見つけたら味わって。" },
  { rank: "吉", message: "ゆっくり漂うのが正解の一年。あせらなくても、ちゃんと前に進んでいるよ。" },
  { rank: "末吉", message: "じわじわ上向く一年。秋ごろには、思ったより遠くまで泳いでいるはず。" },
] as const;

/**
 * ラッキースポットは、どの結果でも加茂水族館。
 * 2026年4月から、命名権による通称になっている(正式名称は鶴岡市立加茂水族館)。
 */
export const LUCKY_SPOT_PARTS = ["東北エプソン", "アクアリウム", "かもすい"] as const;
export const LUCKY_SPOT = LUCKY_SPOT_PARTS.join("");

export type Draw = { year: string; slug: string; fortune: number };

/** JST の今年。 */
export function jstYear(nowMs: number): string {
  return jstDay(nowMs).slice(0, 4);
}

/** 相棒と運勢を選ぶ。相棒は、ほかにいれば直前(`previous`)と違うクラゲにする。`slugs` は 1 件以上。 */
export function draw(slugs: readonly string[], year: string, previous?: string, random: () => number = Math.random): Draw {
  const others = slugs.filter((s) => s !== previous);
  const pool = others.length > 0 ? others : slugs;
  return { year, slug: pool[Math.floor(random() * pool.length)], fortune: Math.floor(random() * FORTUNES.length) };
}

/**
 * 決まった種から同じ並びの乱数を作る(mulberry32)。
 * 泡や小さなクラゲの位置を Math.random で決めると、サーバーとブラウザで値が変わり、
 * 表示がずれる(ハイドレーションエラー)ので、固定の種を使う。
 */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function between(random: () => number, min: number, max: number): number {
  return min + random() * (max - min);
}

import type { CSSProperties } from "react";
import { between, seededRandom } from "./random";

type Props = {
  /** 泡の数 */
  count?: number;
  /** 乱数の種(同じ値なら同じ配置) */
  seed?: number;
};

/** 横にゆれながら上っていく泡。画面に固定して、文字の後ろに置く。 */
export function Bubbles({ count = 18, seed = 7 }: Props) {
  const random = seededRandom(seed);
  const bubbles = Array.from({ length: count }, (_, i) => {
    const size = between(random, 6, 22);
    return {
      key: i,
      style: {
        left: `${between(random, 2, 98).toFixed(1)}%`,
        // 数値で渡す(文字列だと単位が付かず、ブラウザが無視する)
        width: Math.round(size * 10) / 10,
        height: Math.round(size * 10) / 10,
        animationDuration: `${between(random, 9, 17).toFixed(1)}s`,
        animationDelay: `-${between(random, 0, 17).toFixed(1)}s`,
      } satisfies CSSProperties,
    };
  });

  return (
    <div className="ambient-layer bubbles" aria-hidden="true">
      {bubbles.map((b) => (
        <span key={b.key} className="bub" style={b.style} />
      ))}
    </div>
  );
}

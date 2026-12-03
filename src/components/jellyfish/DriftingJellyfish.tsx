import type { CSSProperties } from "react";
import { Jellyfish } from "./Jellyfish";
import { JELLYFISH_COLOR_LIST } from "./palette";
import { between, seededRandom } from "./random";

type Props = {
  /** 小さなクラゲの数 */
  count?: number;
  /** 乱数の種(同じ値なら同じ配置) */
  seed?: number;
};

/**
 * 画面を左右にゆっくり横切る小さなクラゲ。画面に固定して、文字の後ろに置く。
 * 遠くのもの(小さいもの)ほど薄く、ぼかす。
 */
export function DriftingJellyfish({ count = 12, seed = 11 }: Props) {
  const random = seededRandom(seed);
  const items = Array.from({ length: count }, (_, i) => {
    const width = Math.round(between(random, 36, 100));
    const far = (100 - width) / 64; // 0(近い)〜1(遠い)
    return {
      key: i,
      width,
      color: JELLYFISH_COLOR_LIST[i % JELLYFISH_COLOR_LIST.length],
      leftToRight: i % 2 === 0,
      style: {
        top: `${between(random, 4, 92).toFixed(1)}%`,
        "--x": `${between(random, 4, 90).toFixed(1)}%`, // 動きを止めたときの置き場所
        "--drift-opacity": (0.55 - far * 0.25).toFixed(2),
        animationDuration: `${between(random, 44, 76).toFixed(0)}s`,
        animationDelay: `-${between(random, 0, 70).toFixed(0)}s`,
      } as CSSProperties,
      bobDuration: `${between(random, 5, 9).toFixed(1)}s`,
    };
  });

  return (
    <div className="ambient-layer drift" aria-hidden="true">
      {items.map((it) => (
        <div
          key={it.key}
          className={it.leftToRight ? "far" : "far far-left"}
          style={it.style}
        >
          <div className="bob" style={{ animationDuration: it.bobDuration }}>
            <Jellyfish color={it.color} width={it.width} tentacles={2} face={false} delay={-(it.key % 4)} />
          </div>
        </div>
      ))}
    </div>
  );
}

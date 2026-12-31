import type { CSSProperties } from "react";
import { SpeciesKurage } from "@/components/jellyfish/SpeciesKurage";
import { between, seededRandom } from "@/components/jellyfish/random";

// 大吉のときに、群れで浮かんでくるクラゲ(絵はかざり)
const SWARM = ["mizukurage", "akakurage", "amakusakurage", "urikurage", "asagaokurage", "echizenkurage"] as const;

/**
 * 引いたときに一度だけ流れる演出。泡が上がり、`special`(大吉)ではクラゲの群れも浮かぶ。
 * 飾りなので読み上げない。「動きを減らす」設定では CSS で丸ごと出さない。
 */
export function OmikujiEffects({ special }: { special: boolean }) {
  const random = seededRandom(special ? 11 : 5);
  const bubbles = Array.from({ length: special ? 24 : 12 }, (_, i) => {
    const size = Math.round(between(random, 8, 22));
    return (
      <i
        key={i}
        style={{ left: `${between(random, 4, 92).toFixed(1)}%`, width: size, animationDelay: `${between(random, 0, 0.9).toFixed(2)}s` }}
      />
    );
  });

  return (
    <div className="omikuji-fx" aria-hidden="true">
      {bubbles}
      {special &&
        SWARM.map((slug, i) => (
          <span key={slug} className="omikuji-swarm" style={{ left: `${4 + i * 15}%`, animationDelay: `${(i % 3) * 0.3}s` } satisfies CSSProperties}>
            <SpeciesKurage slug={slug} width={48} />
          </span>
        ))}
    </div>
  );
}

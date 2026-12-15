import type { CSSProperties, ReactNode } from "react";
import { Kurage } from "@/components/tank/Kurage";
import { WATERS, type TankConfig } from "@/lib/tank/config";
import { layoutDecorations, layoutFish } from "@/lib/tank/layout";
import type { Picks } from "@/lib/tank/picks";
import { TANK_SPECIES } from "@/lib/tank/species";

export type TankProps = {
  config: TankConfig;
  picks: Picks;
  /** 表示する順の slug(クラゲ一覧と同じ並び) */
  order: string[];
  /** slug → クラゲの名前 */
  names: Record<string, string>;
  /** 水槽の左上の名札。省略すると出さない */
  plate?: string;
  /** 渡すと、クラゲが押せるボタンになる */
  onFishClick?: (slug: string) => void;
  /** 水槽の中に重ねる部品(紹介カードなど) */
  children?: ReactNode;
};

/** 水槽そのもの。装飾はすべて aria-hidden で、読み上げるのはクラゲのボタンと名札だけ。 */
export function Tank({
  config,
  picks,
  order,
  names,
  plate,
  onFishClick,
  children,
}: TankProps) {
  const water = WATERS.find((w) => w.key === config.water) ?? WATERS[0];
  const deco = layoutDecorations(config);
  const fish = layoutFish(order, picks, config);

  return (
    <div
      className={`tk-tank tk-${config.shape}`}
      style={{ background: water.background }}
    >
      {config.rays && <div className="tk-rays" aria-hidden="true" />}
      {deco.corals.map((c, i) => (
        <svg
          key={`coral-${i}`}
          className="tk-coral"
          viewBox="0 0 100 90"
          style={{ left: `${c.left}%`, width: `${c.width}%` }}
          aria-hidden="true"
        >
          <path
            d="M50 90 C48 70 46 60 36 48 C28 38 24 26 26 14 M47 66 C56 54 64 46 66 30 C67 22 72 14 78 10 M41 54 C34 50 22 50 14 40 M60 46 C70 44 80 46 88 38"
            style={{
              fill: "none",
              stroke: c.color,
              strokeWidth: 9,
              strokeLinecap: "round",
            }}
          />
          <circle cx="26" cy="14" r="6" style={{ fill: c.color }} />
          <circle cx="78" cy="10" r="6" style={{ fill: c.color }} />
          <circle cx="14" cy="40" r="5" style={{ fill: c.color }} />
          <circle cx="88" cy="38" r="5" style={{ fill: c.color }} />
        </svg>
      ))}
      {deco.weeds.map((w, i) => (
        <svg
          key={`weed-${i}`}
          className="tk-weed"
          viewBox="0 0 60 180"
          style={{
            left: `${w.left}%`,
            width: `${w.width}%`,
            animationDelay: `-${w.delay}s`,
          }}
          aria-hidden="true"
        >
          <path
            d="M30 180 C22 140 38 112 28 80 C20 56 30 30 26 6 C34 30 40 56 34 82 C44 112 30 140 36 180 Z"
            style={{ fill: w.c1 }}
          />
          <path
            d="M26 180 C14 150 8 128 12 100 C14 84 6 66 4 50 C14 66 22 84 20 102 C18 128 26 150 32 180 Z"
            style={{ fill: w.c2 }}
          />
          <path
            d="M34 180 C44 156 52 134 48 112 C46 96 52 82 56 70 C58 86 56 100 56 114 C58 136 48 158 40 180 Z"
            style={{ fill: w.c2 }}
          />
        </svg>
      ))}
      {config.sand && (
        <div aria-hidden="true">
          <div className="tk-sand" />
          {deco.rocks.map((r, i) => (
            <div
              key={`rock-${i}`}
              className="tk-rock"
              style={{
                left: `${r.left}%`,
                bottom: `${r.bottom}%`,
                width: `${r.width}%`,
                aspectRatio: r.aspect,
              }}
            />
          ))}
        </div>
      )}
      {config.airStone && (
        <div
          className="tk-stone"
          style={{ left: `${deco.stoneLeft}%` }}
          aria-hidden="true"
        />
      )}
      {fish.length === 0 && (
        <div className="tk-empty">まだクラゲがいません</div>
      )}
      {fish.map((f) => {
        const sp = TANK_SPECIES[f.slug];
        const name = names[f.slug] ?? f.slug;
        const style = {
          position: "absolute",
          left: `${f.left}%`,
          top: f.top === undefined ? undefined : `${f.top}%`,
          bottom: f.bottom === undefined ? undefined : `${f.bottom}%`,
          width: `${f.width}%`,
          "--sx": `${f.swimX}%`,
          "--sy": `${f.swimY}%`,
          animationDuration: `${f.duration}s`,
          animationDelay: `${f.delay}s`,
          filter: `drop-shadow(0 0 ${f.glow}px ${sp.color})`,
        } as CSSProperties;
        const body = (
          <>
            <Kurage shape={sp.shape} color={sp.color} deco={sp.deco} />
            {config.showNames && <span className="tk-name">{name}</span>}
          </>
        );
        const cls = `tk-fish ${f.stay ? "kg-stay" : "kg-swim"}`;
        return onFishClick ? (
          <button
            key={`${f.slug}-${f.nth}`}
            type="button"
            className={cls}
            style={style}
            aria-label={`${name}の紹介を見る`}
            onClick={() => onFishClick(f.slug)}
          >
            {body}
          </button>
        ) : (
          <div
            key={`${f.slug}-${f.nth}`}
            className={cls}
            style={style}
            role="img"
            aria-label={name}
          >
            {body}
          </div>
        );
      })}
      {deco.bubbles.map((b, i) => (
        <div
          key={`bub-${i}`}
          className="tk-bub"
          style={{
            left: `${b.left}%`,
            width: b.size,
            height: b.size,
            animationDuration: `${b.duration}s`,
            animationDelay: `-${b.delay}s`,
          }}
          aria-hidden="true"
        />
      ))}
      {deco.snow.map((s, i) => (
        <div
          key={`snow-${i}`}
          className="tk-snow"
          style={{
            left: `${s.left}%`,
            width: s.size,
            height: s.size,
            animationDuration: `${s.duration}s`,
            animationDelay: `-${s.delay}s`,
          }}
          aria-hidden="true"
        />
      ))}
      <div className="tk-glass" aria-hidden="true" />
      {plate && <div className="tk-plate">{plate}</div>}
      {children}
    </div>
  );
}

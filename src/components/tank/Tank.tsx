"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { WATER_INFO, type TankConfig } from "@/lib/tank/config";
import { decorate, placeFish } from "@/lib/tank/layout";
import type { Picks } from "@/lib/tank/selection";
import { Kurage } from "./Kurage";

/**
 * 水槽そのもの(#92)。「ととのえる」と「ながめる」の両方で使う。
 * 形・水の色・飾りは `design/mock/Tank.dc.html` と同じ。配置は `lib/tank/layout.ts` の計算。
 */
export type TankProps = {
  picks: Picks;
  /** 表示する順(図鑑の並び)の slug。 */
  order: readonly string[];
  /** slug → クラゲの名前(ボタンの名前と名前札に使う)。 */
  names: Readonly<Record<string, string>>;
  config: TankConfig;
  /** 渡すと、クラゲが押せる `<button>` になる(押したボタンも渡す。閉じたときにフォーカスを戻すため)。渡さないときは飾りだけ。 */
  onSelectFish?: (slug: string, trigger: HTMLElement) => void;
  /** 水槽の中に重ねるもの(紹介カードなど)。 */
  children?: ReactNode;
};

type FishVars = CSSProperties & { "--sx": string; "--sy": string };

const pct = (n: number) => `${Math.round(n * 10) / 10}%`;

/** 画面の外・タブが裏にあるあいだは、アニメーションを止める(12匹+飾りで、古い端末が重くならないように)。 */
function useRunning<T extends Element>(ref: React.RefObject<T | null>) {
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  useEffect(() => {
    const onChange = () => setTabVisible(document.visibilityState !== "hidden");
    document.addEventListener("visibilitychange", onChange);
    // 裏のタブで表示されたとき(別タブの変更で作り直されたときなど)、次の切り替えを待たずに合わせる
    onChange();
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);
  return inView && tabVisible;
}

export function Tank({ picks, order, names, config, onSelectFish, children }: TankProps) {
  const fish = placeFish(picks, order, config);
  const deco = decorate(config);
  const empty = fish.length === 0;
  const rootRef = useRef<HTMLDivElement>(null);
  const running = useRunning(rootRef);

  return (
    <div ref={rootRef} className={`tk-tank tk-${config.shape}${running ? "" : " tk-paused"}`} style={{ background: WATER_INFO[config.water].background }}>
      {config.water === "aurora" && (
        <div className="tk-aurora" aria-hidden="true">
          <i /><i /><i />
        </div>
      )}

      {config.rays && <div className="tk-rays" aria-hidden="true" />}

      {deco.weeds.map((w, i) => (
        <svg key={`wd${i}`} className="tk-weed" viewBox="0 0 60 180" style={{ left: pct(w.left), width: pct(w.width), animationDelay: `-${w.delay}s` }} aria-hidden="true">
          <path d="M30 180 C22 140 38 112 28 80 C20 56 30 30 26 6 C34 30 40 56 34 82 C44 112 30 140 36 180 Z" style={{ fill: w.color1 }} />
          <path d="M26 180 C14 150 8 128 12 100 C14 84 6 66 4 50 C14 66 22 84 20 102 C18 128 26 150 32 180 Z" style={{ fill: w.color2 }} />
          <path d="M34 180 C44 156 52 134 48 112 C46 96 52 82 56 70 C58 86 56 100 56 114 C58 136 48 158 40 180 Z" style={{ fill: w.color2 }} />
        </svg>
      ))}

      {/* 積雪は砂の上、岩と水草より後ろ */}
      {config.sand && (
        <div aria-hidden="true">
          <div className="tk-sand" />
          {config.snowfall && <div className="tk-drift" />}
          {deco.rocks.map((r, i) => (
            <div key={i} className="tk-rock" style={{ left: pct(r.left), bottom: `${r.bottom}%`, width: pct(r.width), aspectRatio: String(r.aspect) }} />
          ))}
        </div>
      )}

      {/* 砂・岩より後ろに書いて前に出し、砂の上に立たせる(同じ z-index では後の要素が上) */}
      {deco.corals.map((c, i) => (
        <svg key={`co${i}`} className="tk-coral" viewBox="0 0 100 90" style={{ left: pct(c.left), width: pct(c.width), ...(config.sand ? { bottom: "9%" } : null) }} aria-hidden="true">
          <path d="M50 90 C48 70 46 60 36 48 C28 38 24 26 26 14 M47 66 C56 54 64 46 66 30 C67 22 72 14 78 10 M41 54 C34 50 22 50 14 40 M60 46 C70 44 80 46 88 38" style={{ fill: "none", stroke: c.color, strokeWidth: 9, strokeLinecap: "round" }} />
          <circle cx="26" cy="14" r="6" style={{ fill: c.color }} /><circle cx="78" cy="10" r="6" style={{ fill: c.color }} /><circle cx="14" cy="40" r="5" style={{ fill: c.color }} /><circle cx="88" cy="38" r="5" style={{ fill: c.color }} />
        </svg>
      ))}

      {config.airStone && <div className="tk-stone" style={{ left: pct(deco.stoneLeft) }} aria-hidden="true" />}

      {config.snowfall && !config.sand && <div className="tk-drift" aria-hidden="true" />}

      {empty && <div className="tk-empty"><span>まだクラゲがいません</span></div>}

      {fish.map((f) => {
        const name = names[f.slug] ?? f.slug;
        const style: FishVars = {
          position: "absolute",
          left: pct(f.left),
          width: pct(f.width),
          ...(f.top !== undefined ? { top: pct(f.top) } : {}),
          ...(f.bottom !== undefined ? { bottom: pct(f.bottom) } : {}),
          "--sx": `${f.sx}%`,
          "--sy": `${f.sy}%`,
          animationDuration: `${f.duration}s`,
          animationDelay: `${f.delay}s`,
          filter: `drop-shadow(0 0 ${f.glow}px ${f.look.color})`,
        };
        const className = `tk-fish ${f.motion === "swim" ? "kg-swim" : "kg-stay"}`;
        const inner = (
          <>
            <Kurage shape={f.look.shape} color={f.look.color} deco={f.look.deco.join(" ")} />
            {config.showNames && <span className="tk-name">{name}</span>}
          </>
        );
        return onSelectFish ? (
          <button key={f.index} type="button" className={className} style={style} aria-label={`${name}の紹介を見る`} data-slug={f.slug} onClick={(e) => onSelectFish(f.slug, e.currentTarget)}>
            {inner}
          </button>
        ) : (
          <div key={f.index} className={className} style={style} data-slug={f.slug}>
            {inner}
          </div>
        );
      })}

      {deco.bubbles.map((b, i) => (
        <div key={`bb${i}`} className="tk-bub" style={{ left: `${b.left}%`, width: b.size, height: b.size, animationDuration: `${b.duration}s`, animationDelay: `-${b.delay}s` }} aria-hidden="true" />
      ))}
      {deco.snow.map((s, i) => (
        <div key={`sn${i}`} className="tk-snow" style={{ left: `${s.left}%`, width: s.size, height: s.size, animationDuration: `${s.duration}s`, animationDelay: `-${s.delay}s` }} aria-hidden="true" />
      ))}

      {deco.flakes.map((s, i) => (
        <div key={`fl${i}`} className={s.crystal ? "tk-flake tk-crystal" : "tk-flake"} style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size, animationDuration: `${s.duration}s`, animationDelay: `-${s.delay}s` }} aria-hidden="true">
          {s.crystal && (
            <svg viewBox="-10 -10 20 20">
              <path d="M0-9V9M-7.8-4.5L7.8 4.5M-7.8 4.5L7.8-4.5M-3-8L0-5L3-8M-3 8L0 5L3 8" />
            </svg>
          )}
        </div>
      ))}

      <div className="tk-glass" aria-hidden="true" />
      {children}
    </div>
  );
}

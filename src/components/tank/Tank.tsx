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

/** 雪の結晶の枝(上向きの1本)。小枝が2段のものと、先がひし形のもの。 */
const CRYSTAL_ARMS = ["M0-3V-10.5M-3.2-9.4L0-6.6L3.2-9.4M-2-6L0-4.2L2-6", "M0-3V-8M-2.8-7.8L0-5.4L2.8-7.8M0-8L-1.4-9.6L0-11.2L1.4-9.6Z"] as const;

/** 水槽の底に立つ雪だるま。 */
function Snowman() {
  return (
    <svg className="tk-snowman" viewBox="0 0 80 100" aria-hidden="true">
      <path d="M20 56L5 44M10 48L8 39M60 56L75 42M70 47L76 49" fill="none" stroke="#8a5f3c" strokeWidth="3" strokeLinecap="round" />
      <circle cx="40" cy="73" r="25" fill="#f7fbff" />
      <circle cx="40" cy="38" r="19" fill="#fff" />
      <path d="M62 62A25 25 0 0 1 22 90A30 30 0 0 0 62 62Z" fill="#cfdcf2" />
      <path d="M25 21L29 5H51L55 21Z" fill="#3f6fc4" />
      <rect x="20" y="19" width="40" height="5" rx="2.5" fill="#2f579e" />
      <circle cx="33" cy="35" r="2.6" fill="#26314d" />
      <circle cx="47" cy="35" r="2.6" fill="#26314d" />
      <path d="M40 39L55 43L40 45Z" fill="#ff9240" />
      <path d="M33 47Q40 52 47 47" fill="none" stroke="#26314d" strokeWidth="2" strokeLinecap="round" />
      <circle cx="28" cy="43" r="3.4" fill="#ffaebb" />
      <circle cx="54" cy="47" r="3" fill="#ffaebb" />
      <path d="M24 52Q40 61 56 52L57 59Q40 69 23 59Z" fill="#e5484d" />
      <path d="M46 61L54 61L57 77L48 78Z" fill="#c93a40" />
      <circle cx="40" cy="73" r="2.8" fill="#26314d" />
      <circle cx="40" cy="84" r="2.8" fill="#26314d" />
    </svg>
  );
}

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

      {/* 積雪や砂より後ろに書いて、上に立たせる */}
      {config.snowman && <Snowman />}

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
            <svg viewBox="-12 -12 24 24">
              {/* 1本の枝を6方向に回して、六花にする。形は2種類を交互に使う */}
              {[0, 60, 120, 180, 240, 300].map((deg) => (
                <path key={deg} transform={`rotate(${deg})`} d={CRYSTAL_ARMS[i % 12 === 0 ? 0 : 1]} />
              ))}
              <path d="M0-3.2L2.8-1.6V1.6L0 3.2L-2.8 1.6V-1.6Z" />
            </svg>
          )}
        </div>
      ))}

      <div className="tk-glass" aria-hidden="true" />
      {children}
    </div>
  );
}

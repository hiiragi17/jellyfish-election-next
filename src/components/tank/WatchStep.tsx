"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { tankTitle, type TankConfig } from "@/lib/tank/config";
import type { TankJellyfish } from "@/lib/tank/page-data";
import type { Picks } from "@/lib/tank/selection";
import { lookOf } from "@/lib/tank/species";
import { FocusCard } from "./FocusCard";
import { Kurage } from "./Kurage";
import { Tank } from "./Tank";

// 横長の水槽は、この幅以下だと内側の高さが足りず、長い紹介カードが上で切れる(600〜700px で 280px 前後)
const NARROW = "(max-width: 720px)";
const subscribeNarrow = (cb: () => void) => {
  const mq = window.matchMedia?.(NARROW);
  mq?.addEventListener("change", cb);
  return () => mq?.removeEventListener("change", cb);
};
const getNarrow = () => window.matchMedia?.(NARROW).matches ?? false;
/** 横長の水槽を狭く見ているか。サーバー描画では false(紹介カードは操作後にしか出ないので食い違わない)。 */
const useNarrow = () => useSyncExternalStore(subscribeNarrow, getNarrow, () => false);

type Props = {
  jellyfishes: readonly TankJellyfish[];
  picks: Picks;
  config: TankConfig;
  onChange: (patch: Partial<TankConfig>) => void;
  onBack: () => void;
};

/** 手順3「ながめる」(#95)。水槽を大きく見せ、クラゲを押すと紹介カードが出る。 */
export function WatchStep({ jellyfishes, picks, config, onChange, onBack }: Props) {
  const [focus, setFocus] = useState<{ slug: string; n: number } | null>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const order = jellyfishes.map((j) => j.slug);
  const names = Object.fromEntries(jellyfishes.map((j) => [j.slug, j.name]));
  const picked = jellyfishes.filter((j) => picks[j.slug]);
  const current = picked.find((j) => j.slug === focus?.slug) ?? null;
  // まるい水槽と、幅が狭いときの横長の水槽は、水槽の外に出す(円の中や低い水槽の中では紹介カードが切れるため)。たて長は高さがあるので、幅によらず中に置く
  const narrow = useNarrow();
  const outside = config.shape === "round" || (config.shape === "wide" && narrow);

  const open = useCallback((slug: string, el: HTMLElement) => {
    trigger.current = el;
    // 同じクラゲを選び直したときも、カードへフォーカスを移すため、押すたびに値を変える
    setFocus((f) => ({ slug, n: (f?.n ?? 0) + 1 }));
  }, []);

  const close = useCallback(() => {
    setFocus(null);
    const el = trigger.current;
    trigger.current = null;
    if (el?.isConnected) el.focus();
  }, []);

  useEffect(() => {
    if (!focus) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [focus, close]);

  const card = current && <FocusCard jellyfish={current} outside={outside} focusKey={focus?.n ?? 0} onClose={close} />;

  return (
    <div className="tk-watch">
      {/* 水槽の名前は水槽の外(上)に出す。中に置くとクラゲが札の裏を泳いでしまう */}
      <p className="tk-watch-name">{tankTitle(config.name)}</p>
      <Tank picks={picks} order={order} names={names} config={config} onSelectFish={open}>
        {!outside && card}
      </Tank>
      {outside && card}

      <div className="tk-watch-bar">
        <span className="tk-watch-label">泳ぐ速さ</span>
        <button type="button" className={config.slow ? "tk-chip tk-chip-on" : "tk-chip"} aria-pressed={config.slow} onClick={() => onChange({ slow: true })}>
          ゆっくり
        </button>
        <button type="button" className={!config.slow ? "tk-chip tk-chip-on" : "tk-chip"} aria-pressed={!config.slow} onClick={() => onChange({ slow: false })}>
          ふつう
        </button>
        <button type="button" className={config.showNames ? "tk-chip tk-chip-on" : "tk-chip"} aria-pressed={config.showNames} onClick={() => onChange({ showNames: !config.showNames })}>
          名前を表示
        </button>
        <span className="tk-watch-spacer" />
        <button type="button" className="btn btn-sub tk-watch-back" onClick={onBack}>
          水槽をととのえる
        </button>
      </div>

      <section aria-labelledby="tk-watch-list" className="tk-watch-list">
        <h2 id="tk-watch-list" className="tk-watch-title">
          この水槽のクラゲ<span className="tk-watch-count">{picked.reduce((n, j) => n + picks[j.slug], 0)} 匹</span>
        </h2>
        <p className="tk-hint">名前か、水槽の中のクラゲを押すと紹介が出ます。</p>
        <ul className="tk-watch-chips">
          {picked.map((j) => {
            const look = lookOf(j.slug);
            return (
              <li key={j.slug}>
                <button type="button" className="tk-chip" onClick={(e) => open(j.slug, e.currentTarget)}>
                  <span className="tk-mini tk-mini-s">
                    <Kurage shape={look.shape} color={look.color} deco={look.deco.join(" ")} still />
                  </span>
                  {j.name}
                  <span className="tk-chip-count">×{picks[j.slug]}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

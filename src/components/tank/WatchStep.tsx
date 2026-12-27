"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import type { TankConfig } from "@/lib/tank/config";
import type { TankJellyfish } from "@/lib/tank/page-data";
import { countOf, type Picks } from "@/lib/tank/selection";
import { DEFAULT_VOLUME, soundSupported, startTankSound, type TankSound } from "@/lib/tank/sound";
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

const subscribeNever = () => () => {};

type Props = {
  jellyfishes: readonly TankJellyfish[];
  picks: Picks;
  config: TankConfig;
  onChange: (patch: Partial<TankConfig>) => void;
  /** 「水槽をととのえる」へ戻る。共有リンクで開いた(読み取り専用の)ときは、代わりに `action` を出す */
  onBack?: () => void;
  action?: ReactNode;
  /** 「ながめる」の画面に出す共有ボタンなど */
  share?: ReactNode;
};

/** 手順3「ながめる」(#95)。水槽を大きく見せ、クラゲを押すと紹介カードが出る。 */
export function WatchStep({ jellyfishes, picks, config, onChange, onBack, action, share }: Props) {
  const [focus, setFocus] = useState<{ slug: string; n: number } | null>(null);
  const trigger = useRef<HTMLElement | null>(null);

  // 音(#100)。最初は鳴らさない。この画面を離れる・タブが裏になるときは止める
  // 共有リンクを直接開くとサーバー描画から始まるので、対応判定は hydration 後に反映する
  const canSound = useSyncExternalStore(subscribeNever, soundSupported, () => false);
  const [soundOn, setSoundOn] = useState(false);
  const [volume, setVolume] = useState(DEFAULT_VOLUME);
  const sound = useRef<TankSound | null>(null);
  const bubbleRef = useRef({ bubbles: config.bubbles, airStone: config.airStone });
  useEffect(() => {
    bubbleRef.current = { bubbles: config.bubbles, airStone: config.airStone };
  }, [config.bubbles, config.airStone]);
  const stopSound = useCallback(() => {
    sound.current?.stop();
    sound.current = null;
    setSoundOn(false);
  }, []);
  const toggleSound = () => {
    if (sound.current) return stopSound();
    // 雪は「ととのえる」で切り替えるので、鳴らし始めたときの設定で音を決める
    sound.current = startTankSound(() => bubbleRef.current, volume, config.snowfall);
    setSoundOn(sound.current !== null);
  };
  // 鳴らしている間に雪の設定が変わったら(別のタブの変更が届いたとき)、止める。鳴らし直しは、ボタンの操作が要る端末があるのでしない
  useEffect(() => stopSound, [config.snowfall, stopSound]);
  useEffect(() => {
    const onVisibility = () => (document.visibilityState === "hidden" ? sound.current?.suspend() : sound.current?.resume());
    // ページを離れる(戻るで BFCache に入る場合を含む)ときは、止めるだけでなく「音なし」の表示に戻す。
    // 戻ってきたときに、操作なしで鳴り出さないため
    const onPageHide = () => stopSound();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      sound.current?.stop();
      sound.current = null;
    };
  }, [stopSound]);
  const order = jellyfishes.map((j) => j.slug);
  const names = Object.fromEntries(jellyfishes.map((j) => [j.slug, j.name]));
  const picked = jellyfishes.filter((j) => countOf(picks, j.slug) > 0);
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
        {canSound && (
          <>
            <button type="button" className={soundOn ? "tk-chip tk-chip-on tk-sound" : "tk-chip tk-sound"} aria-pressed={soundOn} onClick={toggleSound}>
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
                {soundOn ? (
                  <path d="M16 8.5c1.2 1 1.8 2.2 1.8 3.5s-.6 2.5-1.8 3.5M18.6 6c2 1.6 3 3.6 3 6s-1 4.4-3 6" style={{ fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" }} />
                ) : (
                  <path d="M16.5 9.5l5 5M21.5 9.5l-5 5" style={{ fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" }} />
                )}
              </svg>
              {soundOn ? "音を止める" : "音を出す"}
            </button>
            {soundOn && (
              <label className="tk-vol">
                音量
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={volume}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setVolume(v);
                    sound.current?.setVolume(v);
                  }}
                />
              </label>
            )}
          </>
        )}
      </div>
      {/* 設定(速さ・名前・音)とは別の行に置く。設定のチップと並ぶと、画面を移るボタンまでトグルの1つに見える */}
      <div className="tk-watch-actions">
        {onBack ? (
          <button type="button" className="btn btn-sub tk-watch-back" onClick={onBack}>
            水槽をととのえる
          </button>
        ) : (
          action
        )}
      </div>
      {share}

      <section aria-labelledby="tk-watch-list" className="tk-watch-list">
        <h2 id="tk-watch-list" className="tk-watch-title">
          この水槽のクラゲ<span className="tk-watch-count">{picked.reduce((n, j) => n + countOf(picks, j.slug), 0)} 匹</span>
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
                  <span className="tk-chip-name">{j.name}</span>
                  <span className="tk-chip-count">×{countOf(picks, j.slug)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

"use client";

import { useRef, useState } from "react";
import { TANK_FILTERS, groupLabel, matchesFilter, type TankFilterKey } from "@/lib/tank/filters";
import type { TankJellyfish } from "@/lib/tank/page-data";
import { MAX_EACH, MAX_TOTAL, canAdd, countOf, totalOf, type Picks } from "@/lib/tank/selection";
import { lookOf } from "@/lib/tank/species";
import { Kurage } from "./Kurage";

type Props = {
  jellyfishes: readonly TankJellyfish[];
  picks: Picks;
  onAdd: (slug: string) => void;
  onRemove: (slug: string) => void;
  onClear: () => void;
  /** 表示中のクラゲが 0 匹でも、図鑑にない保存の種や、初期でない名前・設定が残っているときは押せる */
  canClear: boolean;
  onNext: () => void;
};

/** 手順1「クラゲをえらぶ」(#93)。一覧のカードで追加・削除し、右(スマホでは下)のトレーで匹数を変える。 */
export function PickStep({ jellyfishes, picks, onAdd, onRemove, onClear, canClear, onNext }: Props) {
  const [filter, setFilter] = useState<TankFilterKey>("all");
  const total = totalOf(picks);
  const full = total >= MAX_TOTAL;
  const shown = jellyfishes.filter((j) => matchesFilter(j, filter));
  const picked = jellyfishes.filter((j) => countOf(picks, j.slug) > 0);
  // 操作した行やボタンが消えるとき、キーボードのフォーカスが失われないよう移す先
  const cards = useRef(new Map<string, HTMLButtonElement>());
  const sideTitle = useRef<HTMLHeadingElement>(null);
  const removeFromTray = (slug: string, n: number) => {
    // 最後の1匹を外すと、その行(いま押しているボタン)が消える。一覧の同じクラゲのカードへ移す
    if (n === 1) (cards.current.get(slug) ?? sideTitle.current)?.focus();
    onRemove(slug);
  };
  const clearAll = () => {
    // 「ぜんぶ外す」は 0 匹になると押せなくなるので、トレーの見出しへ移す
    sideTitle.current?.focus();
    onClear();
  };

  return (
    <div className="tk-pick">
      <section aria-label="クラゲの一覧" className="tk-pick-list">
        <div className="tk-chips">
          {TANK_FILTERS.map((f) => (
            <button key={f.key} type="button" className={filter === f.key ? "tk-chip tk-chip-on" : "tk-chip"} aria-pressed={filter === f.key} onClick={() => setFilter(f.key)}>
              {f.label}
              <span className="tk-chip-count">{jellyfishes.filter((j) => matchesFilter(j, f.key)).length}</span>
            </button>
          ))}
        </div>
        <ul className="tk-grid">
          {shown.map((j) => {
            const n = countOf(picks, j.slug);
            const look = lookOf(j.slug);
            const blocked = n === 0 && !canAdd(picks, j.slug);
            return (
              <li key={j.slug}>
                <button
                  type="button"
                  ref={(el) => {
                    if (el) cards.current.set(j.slug, el);
                    else cards.current.delete(j.slug);
                  }}
                  className={n > 0 ? "tk-card on" : "tk-card"}
                  aria-pressed={n > 0}
                  disabled={blocked}
                  onClick={() => (n > 0 ? onRemove(j.slug) : onAdd(j.slug))}
                >
                  {n > 0 && (
                    <span className="tk-badge" aria-hidden="true">
                      ×{n}
                    </span>
                  )}
                  <span className="tk-icon">
                    <Kurage shape={look.shape} color={look.color} deco={look.deco.join(" ")} still />
                  </span>
                  <span className="tk-card-name">{j.name}</span>
                  <span className="tk-card-group">{groupLabel(j.taxClass)}</span>
                  {n > 0 && <span className="sr-only">{n}匹えらんでいます</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <aside className="card tk-side" aria-label="えらんだクラゲ">
        <div className="tk-side-head">
          <h2 className="tk-side-title" ref={sideTitle} tabIndex={-1}>
            えらんだクラゲ
          </h2>
          <span className="tk-side-total" role="status">
            <strong aria-label={`${total}匹`}>{total}</strong> / {MAX_TOTAL} 匹
          </span>
        </div>
        <p className="tk-side-note">1種類につき{MAX_EACH}匹、水槽ぜんたいで{MAX_TOTAL}匹まで入れられます。</p>
        {total === 0 && <p className="tk-side-empty">一覧のクラゲをタップすると、ここに入ります。</p>}
        <ul className="tk-tray">
          {picked.map((j) => {
            const look = lookOf(j.slug);
            const n = countOf(picks, j.slug);
            return (
              <li key={j.slug} className="tk-tray-row">
                <span className="tk-mini">
                  <Kurage shape={look.shape} color={look.color} deco={look.deco.join(" ")} still />
                </span>
                <span className="tk-tray-name">{j.name}</span>
                <button type="button" className="tk-round-btn" aria-label={`${j.name}を1匹へらす`} onClick={() => removeFromTray(j.slug, n)}>
                  −
                </button>
                <span className="tk-tray-count" aria-live="polite">{n}</span>
                <button type="button" className="tk-round-btn" aria-label={`${j.name}を1匹ふやす`} disabled={!canAdd(picks, j.slug)} onClick={() => onAdd(j.slug)}>
                  +
                </button>
              </li>
            );
          })}
        </ul>
        {full && (
          <p className="tk-side-full" role="status">
            水槽がいっぱいになりました。
          </p>
        )}
        <div className="tk-side-actions">
          <button type="button" className="btn btn-main" disabled={total === 0} onClick={onNext}>
            水槽をととのえる
          </button>
          <button type="button" className="btn btn-sub" disabled={!canClear} onClick={clearAll}>
            ぜんぶ外す
          </button>
        </div>
      </aside>

      {/* 幅が狭いとき(トレーが一覧の下に回るとき)だけ出す、画面の下の固定バー。一覧が長く、下のトレーまで行かないと次へ進めないため。
          広い幅では display:none(読み上げにも出ない)。人数の読み上げは、トレー側の role="status" が受け持つ */}
      <div className="tk-bar">
        <span className="tk-bar-text" aria-hidden="true">
          {total === 0 ? "クラゲをえらんでね" : `${total} / ${MAX_TOTAL} 匹`}
        </span>
        <button type="button" className="btn btn-main tk-bar-btn" disabled={total === 0} onClick={onNext}>
          つぎへ:水槽をととのえる
        </button>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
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
  onNext: () => void;
};

/** 手順1「クラゲをえらぶ」(#93)。一覧のカードで追加・削除し、右(スマホでは下)のトレーで匹数を変える。 */
export function PickStep({ jellyfishes, picks, onAdd, onRemove, onClear, onNext }: Props) {
  const [filter, setFilter] = useState<TankFilterKey>("all");
  const total = totalOf(picks);
  const full = total >= MAX_TOTAL;
  const shown = jellyfishes.filter((j) => matchesFilter(j, filter));
  const picked = jellyfishes.filter((j) => countOf(picks, j.slug) > 0);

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
          <h2 className="tk-side-title">えらんだクラゲ</h2>
          <span className="tk-side-total">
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
                <button type="button" className="tk-round-btn" aria-label={`${j.name}を1匹へらす`} onClick={() => onRemove(j.slug)}>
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
          <button type="button" className="btn btn-sub" disabled={total === 0} onClick={onClear}>
            ぜんぶ外す
          </button>
        </div>
      </aside>
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import { Kurage } from "@/components/tank/Kurage";
import { Tank } from "@/components/tank/Tank";
import { TankSettings } from "@/components/tank/TankSettings";
import {
  DEFAULT_CONFIG,
  MAX_EACH,
  MAX_TOTAL,
  type TankConfig,
} from "@/lib/tank/config";
import { groupLabel, matchesFilter, TANK_FILTERS } from "@/lib/tank/filters";
import type { TankJellyfish } from "@/lib/tank/page-data";
import {
  addPick,
  canAdd,
  removePick,
  totalPicks,
  type Picks,
} from "@/lib/tank/picks";
import { TANK_SPECIES } from "@/lib/tank/species";

type Props = { jellyfishes: TankJellyfish[] };

type Step = "pick" | "setup";

/** 水槽づくり全体。手順 1「クラゲをえらぶ」・2「水槽をととのえる」。手順 3 は #95 で足す。 */
export function TankBuilder({ jellyfishes }: Props) {
  const [picks, setPicks] = useState<Picks>({});
  const [filterKey, setFilterKey] = useState("all");
  const [step, setStep] = useState<Step>("pick");
  const [config, setConfig] = useState<TankConfig>(DEFAULT_CONFIG);
  const total = totalPicks(picks);
  const full = total >= MAX_TOTAL;
  const filter =
    TANK_FILTERS.find((f) => f.key === filterKey) ?? TANK_FILTERS[0];

  const counts = useMemo(
    () =>
      TANK_FILTERS.map((f) => ({
        ...f,
        count: jellyfishes.filter((j) => matchesFilter(f, j.taxClass)).length,
      })),
    [jellyfishes],
  );
  const shown = jellyfishes.filter((j) => matchesFilter(filter, j.taxClass));
  const chosen = jellyfishes.filter((j) => picks[j.slug]);
  const order = useMemo(() => jellyfishes.map((j) => j.slug), [jellyfishes]);
  const names = useMemo(
    () => Object.fromEntries(jellyfishes.map((j) => [j.slug, j.name])),
    [jellyfishes],
  );
  // クラゲが 0 匹になったら、手順 1 に戻す
  const current: Step = total === 0 ? "pick" : step;
  const patchConfig = (patch: Partial<TankConfig>) =>
    setConfig((c) => ({ ...c, ...patch }));

  return (
    <>
      <nav className="tk-steps" aria-label="水槽づくりの手順">
        <button
          type="button"
          className={current === "pick" ? "tk-step tk-step-on" : "tk-step"}
          aria-current={current === "pick" ? "step" : undefined}
          onClick={() => setStep("pick")}
        >
          <b>1</b>クラゲをえらぶ
        </button>
        <button
          type="button"
          className={current === "setup" ? "tk-step tk-step-on" : "tk-step"}
          aria-current={current === "setup" ? "step" : undefined}
          disabled={total === 0}
          onClick={() => setStep("setup")}
        >
          <b>2</b>水槽をととのえる
        </button>
        <button type="button" className="tk-step" disabled>
          <b>3</b>ながめる
        </button>
      </nav>

      {current === "setup" && (
        <div className="tk-pick">
          <div className="tk-pick-list">
            <Tank config={config} picks={picks} order={order} names={names} />
          </div>
          <TankSettings
            config={config}
            onChange={patchConfig}
            onWatch={() => undefined}
            onBack={() => setStep("pick")}
          />
        </div>
      )}
      {current === "pick" && (
        <div className="tk-pick">
          <section aria-label="クラゲの一覧" className="tk-pick-list">
            <div
              className="tk-chips"
              role="group"
              aria-label="種類でしぼりこむ"
            >
              {counts.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  className={
                    f.key === filterKey ? "tk-chip tk-chip-on" : "tk-chip"
                  }
                  aria-pressed={f.key === filterKey}
                  onClick={() => setFilterKey(f.key)}
                >
                  {f.label}
                  <span className="tk-chip-count">{f.count}</span>
                </button>
              ))}
            </div>
            <div className="tk-grid">
              {shown.map((j) => {
                const sp = TANK_SPECIES[j.slug];
                const n = picks[j.slug] ?? 0;
                return (
                  <button
                    key={j.slug}
                    type="button"
                    className={n > 0 ? "tk-card tk-card-on" : "tk-card"}
                    aria-pressed={n > 0}
                    onClick={() =>
                      setPicks((p) =>
                        n > 0 ? removePick(p, j.slug) : addPick(p, j.slug),
                      )
                    }
                  >
                    {n > 0 && (
                      <span className="tk-badge" aria-label={`${n}匹`}>
                        ×{n}
                      </span>
                    )}
                    <span className="tk-icon">
                      <Kurage
                        shape={sp.shape}
                        color={sp.color}
                        deco={sp.deco}
                        still
                      />
                    </span>
                    <span className="tk-card-name">{j.name}</span>
                    <span className="tk-card-group">
                      {groupLabel(j.taxClass)}
                    </span>
                  </button>
                );
              })}
            </div>
            {full && (
              <p className="tk-full" role="status">
                水槽がいっぱいになりました。
              </p>
            )}
          </section>

          <aside className="card tk-side" aria-label="えらんだクラゲ">
            <div className="tk-side-head">
              <h2 className="tk-side-title">えらんだクラゲ</h2>
              <span className="tk-total">
                <strong>{total}</strong> / {MAX_TOTAL} 匹
              </span>
            </div>
            <p className="tk-note">
              1種類につき{MAX_EACH}匹、水槽ぜんたいで{MAX_TOTAL}
              匹まで入れられます。
            </p>
            {chosen.length === 0 && (
              <p className="tk-empty-note">
                一覧のクラゲをタップすると、ここに入ります。
              </p>
            )}
            <ul className="tk-tray">
              {chosen.map((j) => {
                const sp = TANK_SPECIES[j.slug];
                const n = picks[j.slug];
                return (
                  <li key={j.slug} className="tk-tray-row">
                    <span className="tk-mini">
                      <Kurage
                        shape={sp.shape}
                        color={sp.color}
                        deco={sp.deco}
                        still
                      />
                    </span>
                    <span className="tk-tray-name">{j.name}</span>
                    <button
                      type="button"
                      className="tk-round-btn"
                      aria-label={`${j.name}を1匹へらす`}
                      onClick={() => setPicks((p) => removePick(p, j.slug))}
                    >
                      −
                    </button>
                    <span className="tk-tray-count" aria-live="polite">
                      {n}
                    </span>
                    <button
                      type="button"
                      className="tk-round-btn"
                      aria-label={`${j.name}を1匹ふやす`}
                      disabled={!canAdd(picks, j.slug)}
                      onClick={() => setPicks((p) => addPick(p, j.slug))}
                    >
                      +
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="tk-side-actions">
              <button
                type="button"
                className="btn btn-main"
                disabled={total === 0}
                onClick={() => setStep("setup")}
              >
                水槽をととのえる
              </button>
              <button
                type="button"
                className="btn btn-sub"
                disabled={total === 0}
                onClick={() => setPicks({})}
              >
                ぜんぶ外す
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}

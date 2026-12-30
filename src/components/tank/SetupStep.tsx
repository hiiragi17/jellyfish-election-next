"use client";

import type { ReactNode } from "react";
import {
  BUBBLE_LEVELS,
  MAX_TANK_NAME_LENGTH,
  SHAPE_INFO,
  TANK_SHAPES,
  WATER_INFO,
  WATER_KEYS,
  DEFAULT_TANK_NAME,
  WINTER_PRESET,
  type BubbleLevel,
  type TankConfig,
} from "@/lib/tank/config";
import type { Picks } from "@/lib/tank/selection";
import { Tank } from "./Tank";

type Props = {
  picks: Picks;
  order: readonly string[];
  names: Readonly<Record<string, string>>;
  config: TankConfig;
  onChange: (patch: Partial<TankConfig>) => void;
  onWatch: () => void;
  onBack: () => void;
};

const BUBBLE_LABEL: Readonly<Record<BubbleLevel, string>> = { none: "なし", some: "すこし", many: "たくさん" };

const SHAPE_ICON: Readonly<Record<(typeof TANK_SHAPES)[number], string>> = {
  wide: "tk-icon-wide",
  round: "tk-icon-round",
  tall: "tk-icon-tall",
};

const TOGGLES: readonly { key: "weed" | "coral" | "sand" | "rays" | "snow" | "snowfall" | "snowman"; label: string }[] = [
  { key: "weed", label: "水草" },
  { key: "coral", label: "サンゴ" },
  { key: "sand", label: "砂と岩" },
  { key: "rays", label: "光の筋" },
  { key: "snow", label: "マリンスノー" },
  { key: "snowfall", label: "雪" },
  { key: "snowman", label: "雪だるま" },
];

function Group({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="tk-group">
      <legend className="tk-group-title">{legend}</legend>
      <div className="tk-group-body">{children}</div>
    </fieldset>
  );
}

/** 手順2「水槽をととのえる」(#94)。選んだクラゲの水槽を見ながら、設定を変える。スマホでは水槽が上、設定が下。 */
export function SetupStep({ picks, order, names, config, onChange, onWatch, onBack }: Props) {
  return (
    <div className="tk-setup">
      <div className="tk-setup-preview">
        <Tank picks={picks} order={order} names={names} config={config} />
      </div>

      <aside className="card tk-side tk-settings" aria-label="水槽の設定">
        <Group legend="季節">
          <button type="button" className="tk-chip" aria-describedby="tank-winter-hint" onClick={() => onChange(WINTER_PRESET)}>
            冬のおすすめ
          </button>
          <p id="tank-winter-hint" className="tk-hint">オーロラの水と雪にして、雪だるまを置き、水草を外します。</p>
        </Group>

        <Group legend="水槽のかたち">
          {TANK_SHAPES.map((s) => (
            <button key={s} type="button" className={config.shape === s ? "tk-opt on" : "tk-opt"} aria-pressed={config.shape === s} onClick={() => onChange({ shape: s })}>
              <span className={`tk-shape-icon ${SHAPE_ICON[s]}`} aria-hidden="true" />
              {SHAPE_INFO[s].label}
            </button>
          ))}
        </Group>

        <Group legend="水の色">
          {WATER_KEYS.map((w) => (
            <button key={w} type="button" className={config.water === w ? "tk-opt on" : "tk-opt"} aria-pressed={config.water === w} onClick={() => onChange({ water: w })}>
              <span className="tk-swatch" style={{ background: WATER_INFO[w].background }} aria-hidden="true" />
              {WATER_INFO[w].label}
            </button>
          ))}
        </Group>

        <Group legend="泡">
          {BUBBLE_LEVELS.map((b) => (
            <button key={b} type="button" className={config.bubbles === b ? "tk-chip tk-chip-on" : "tk-chip"} aria-pressed={config.bubbles === b} onClick={() => onChange({ bubbles: b })}>
              {BUBBLE_LABEL[b]}
            </button>
          ))}
          <button type="button" className={config.airStone ? "tk-chip tk-chip-on" : "tk-chip"} aria-pressed={config.airStone} onClick={() => onChange({ airStone: !config.airStone })}>
            エアストーン
          </button>
        </Group>

        <Group legend="飾り">
          {TOGGLES.map((t) => (
            <button key={t.key} type="button" className={config[t.key] ? "tk-chip tk-chip-on" : "tk-chip"} aria-pressed={config[t.key]} onClick={() => onChange({ [t.key]: !config[t.key] })}>
              {t.label}
            </button>
          ))}
        </Group>

        <div className="tk-group">
          <label htmlFor="tank-name" className="tk-group-title">
            水槽の名前
          </label>
          <input
            id="tank-name"
            type="text"
            className="tk-input"
            maxLength={MAX_TANK_NAME_LENGTH}
            value={config.name}
            placeholder={DEFAULT_TANK_NAME}
            aria-describedby="tank-name-hint tank-name-count"
            onChange={(e) => onChange({ name: e.target.value })}
          />
          <p id="tank-name-hint" className="tk-hint">{MAX_TANK_NAME_LENGTH}文字まで。空のときは<span className="tk-nobr">「{DEFAULT_TANK_NAME}」</span>になります。</p>
          {/* 入力のたびに読み上げない(live にしない)。フォーカスしたとき、説明として読まれる。上限は文字でも伝える(色だけにしない) */}
          <p id="tank-name-count" className="tk-hint tk-count">
            {config.name.length >= MAX_TANK_NAME_LENGTH ? `${MAX_TANK_NAME_LENGTH}文字です(これ以上は入りません)` : `いま ${config.name.length} / ${MAX_TANK_NAME_LENGTH} 文字`}
          </p>
        </div>

        <div className="tk-side-actions">
          <button type="button" className="btn btn-main" onClick={onWatch}>
            この水槽をながめる
          </button>
          <button type="button" className="btn btn-sub" onClick={onBack}>
            クラゲをえらびなおす
          </button>
        </div>
      </aside>
    </div>
  );
}

import type { ReactNode } from "react";
import {
  DEFAULT_TANK_NAME,
  SHAPES,
  TANK_NAME_MAX,
  WATERS,
  type BubbleLevel,
  type TankConfig,
  type TankShape,
} from "@/lib/tank/config";

type Props = {
  config: TankConfig;
  onChange: (patch: Partial<TankConfig>) => void;
  onWatch: () => void;
  onBack: () => void;
};

const SHAPE_ICONS: Record<
  TankShape,
  { width: number; height: number; borderRadius: string }
> = {
  wide: { width: 36, height: 20, borderRadius: "6px" },
  round: { width: 28, height: 28, borderRadius: "50%" },
  tall: { width: 22, height: 30, borderRadius: "8px" },
};

const BUBBLES: { key: BubbleLevel; label: string }[] = [
  { key: "none", label: "なし" },
  { key: "some", label: "すこし" },
  { key: "many", label: "たくさん" },
];

const DECOS: {
  key: "weed" | "coral" | "sand" | "rays" | "snow";
  label: string;
}[] = [
  { key: "weed", label: "水草" },
  { key: "coral", label: "サンゴ" },
  { key: "sand", label: "砂と岩" },
  { key: "rays", label: "光の筋" },
  { key: "snow", label: "マリンスノー" },
];

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="tk-set">
      <legend className="tk-set-title">{title}</legend>
      <div className="tk-set-row">{children}</div>
    </fieldset>
  );
}

function Toggle({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={on ? "tk-chip tk-chip-on" : "tk-chip"}
      aria-pressed={on}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

/** 手順 2「水槽をととのえる」の設定パネル。変えた内容はそのままプレビューに出る。 */
export function TankSettings({ config, onChange, onWatch, onBack }: Props) {
  return (
    <aside className="card tk-side tk-settings" aria-label="水槽の設定">
      <Group title="水槽のかたち">
        {SHAPES.map((s) => (
          <button
            key={s.key}
            type="button"
            className={config.shape === s.key ? "tk-opt tk-opt-on" : "tk-opt"}
            aria-pressed={config.shape === s.key}
            onClick={() => onChange({ shape: s.key })}
          >
            <span
              className="tk-shape-icon"
              aria-hidden="true"
              style={SHAPE_ICONS[s.key]}
            />
            {s.label}
          </button>
        ))}
      </Group>
      <Group title="水の色">
        {WATERS.map((w) => (
          <button
            key={w.key}
            type="button"
            className={config.water === w.key ? "tk-opt tk-opt-on" : "tk-opt"}
            aria-pressed={config.water === w.key}
            onClick={() => onChange({ water: w.key })}
          >
            <span
              className="tk-swatch"
              aria-hidden="true"
              style={{ background: w.background }}
            />
            {w.label}
          </button>
        ))}
      </Group>
      <Group title="泡">
        {BUBBLES.map((b) => (
          <Toggle
            key={b.key}
            on={config.bubbles === b.key}
            onClick={() => onChange({ bubbles: b.key })}
          >
            {b.label}
          </Toggle>
        ))}
        <Toggle
          on={config.airStone}
          onClick={() => onChange({ airStone: !config.airStone })}
        >
          エアストーン
        </Toggle>
      </Group>
      <Group title="飾り">
        {DECOS.map((d) => (
          <Toggle
            key={d.key}
            on={config[d.key]}
            onClick={() => onChange({ [d.key]: !config[d.key] })}
          >
            {d.label}
          </Toggle>
        ))}
      </Group>
      <div className="tk-set">
        <label htmlFor="tank-name" className="tk-set-title">
          水槽の名前
        </label>
        <input
          id="tank-name"
          type="text"
          className="tk-input"
          maxLength={TANK_NAME_MAX}
          value={config.name}
          placeholder={DEFAULT_TANK_NAME}
          onChange={(e) => onChange({ name: e.target.value })}
        />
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
  );
}

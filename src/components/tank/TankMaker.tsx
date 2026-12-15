"use client";

import { useState } from "react";
import { DEFAULT_TANK_CONFIG, type TankConfig } from "@/lib/tank/config";
import type { TankJellyfish } from "@/lib/tank/page-data";
import { add, remove, totalOf, type Picks } from "@/lib/tank/selection";
import { PickStep } from "./PickStep";
import { SetupStep } from "./SetupStep";
import { WatchStep } from "./WatchStep";

export type TankStep = "pick" | "tank" | "watch";

const STEPS: readonly { key: TankStep; label: string }[] = [
  { key: "pick", label: "クラゲをえらぶ" },
  { key: "tank", label: "水槽をととのえる" },
  { key: "watch", label: "ながめる" },
];

/** 水槽づくり全体(#93)。手順の切り替えと、選んだクラゲの状態を持つ。 */
export function TankMaker({ jellyfishes }: { jellyfishes: readonly TankJellyfish[] }) {
  const [step, setStep] = useState<TankStep>("pick");
  const [picks, setPicks] = useState<Picks>({});
  const [config, setConfig] = useState<TankConfig>(DEFAULT_TANK_CONFIG);
  const empty = totalOf(picks) === 0;
  // 0 匹になったら、手順1に戻す(2・3 は押せない)
  const current: TankStep = empty ? "pick" : step;
  const order = jellyfishes.map((j) => j.slug);
  const names = Object.fromEntries(jellyfishes.map((j) => [j.slug, j.name]));

  return (
    <>
      <nav aria-label="水槽づくりの手順" className="tk-steps">
        {STEPS.map((s, i) => (
          <button
            key={s.key}
            type="button"
            className={current === s.key ? "tk-step tk-step-on" : "tk-step"}
            aria-current={current === s.key ? "step" : undefined}
            disabled={s.key !== "pick" && empty}
            onClick={() => setStep(s.key)}
          >
            <b aria-hidden="true">{i + 1}</b>
            {s.label}
          </button>
        ))}
      </nav>

      {current === "pick" ? (
        <PickStep
          jellyfishes={jellyfishes}
          picks={picks}
          onAdd={(slug) => setPicks((p) => add(p, slug))}
          onRemove={(slug) => setPicks((p) => remove(p, slug))}
          onClear={() => setPicks({})}
          onNext={() => setStep("tank")}
        />
      ) : current === "tank" ? (
        <SetupStep
          picks={picks}
          order={order}
          names={names}
          config={config}
          onChange={(patch) => setConfig((c) => ({ ...c, ...patch }))}
          onWatch={() => setStep("watch")}
          onBack={() => setStep("pick")}
        />
      ) : (
        <WatchStep
          jellyfishes={jellyfishes}
          picks={picks}
          config={config}
          onChange={(patch) => setConfig((c) => ({ ...c, ...patch }))}
          onBack={() => setStep("tank")}
        />
      )}
    </>
  );
}

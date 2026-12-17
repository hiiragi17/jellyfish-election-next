"use client";

import { useEffect, useRef, useState } from "react";
import { DEFAULT_TANK_CONFIG, DEFAULT_TANK_NAME, tankTitle, type TankConfig } from "@/lib/tank/config";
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
  // 手順を切り替えると、押していたボタンが画面ごと消える。キーボードのフォーカスを、手順の表示へ移す
  const stepsNav = useRef<HTMLElement>(null);
  const prevStep = useRef(current);
  useEffect(() => {
    if (prevStep.current === current) return;
    prevStep.current = current;
    stepsNav.current?.querySelector<HTMLElement>('[aria-current="step"]')?.focus();
  }, [current]);
  const order = jellyfishes.map((j) => j.slug);
  const names = Object.fromEntries(jellyfishes.map((j) => [j.slug, j.name]));

  return (
    <>
      {/* ながめる では、つけた名前を見出しにする(空のときだけ既定の名前)。名前を別の行に並べると、見出しと二重になる */}
      <h1 className="vote-title">{current === "watch" ? tankTitle(config.name) : DEFAULT_TANK_NAME}</h1>
      <p className="vote-lead">{jellyfishes.length}種類のクラゲから好きな子を選んで、水槽に入れてながめよう。</p>
      <nav aria-label="水槽づくりの手順" className="tk-steps" ref={stepsNav}>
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

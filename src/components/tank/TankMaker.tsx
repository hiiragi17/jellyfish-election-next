"use client";

import { useEffect, useRef, useState } from "react";
import { DEFAULT_TANK_CONFIG, type TankConfig } from "@/lib/tank/config";
import type { TankJellyfish } from "@/lib/tank/page-data";
import { loadTank, saveTank } from "@/lib/tank/storage";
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
  // 保存した中身は、サーバー描画と食い違わないように、表示したあとで読む。
  // 読んだ値が state に入る(restored が true になる)まで保存しない。ref にすると、初期値の空の状態を
  // 保存してしまい、開発時の Strict Mode(2回マウント)で保存済みの水槽が消える。
  const [restored, setRestored] = useState(false);
  const slugs = jellyfishes.map((j) => j.slug);
  const slugKey = slugs.join(",");
  useEffect(() => {
    const saved = loadTank(slugKey ? slugKey.split(",") : []);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage は表示後にしか読めない
    setPicks(saved.picks);
    setConfig(saved.config);
    setRestored(true);
  }, [slugKey]);
  // まだ書いていない最新の状態。デバウンス中に画面を離れても取りこぼさないために持つ
  const pending = useRef<{ picks: Picks; config: TankConfig } | null>(null);
  useEffect(() => {
    if (!restored) return;
    pending.current = { picks, config };
    // 設定の連打で毎回書かないよう、少し待ってから保存する
    const t = setTimeout(() => {
      saveTank({ picks, config });
      pending.current = null;
    }, 300);
    return () => clearTimeout(t);
  }, [picks, config, restored]);
  useEffect(() => {
    const flush = () => {
      if (!pending.current) return;
      saveTank(pending.current);
      pending.current = null;
    };
    // 別ページへの移動(アンマウント)と、タブを閉じる・戻るの両方で確定する
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, []);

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

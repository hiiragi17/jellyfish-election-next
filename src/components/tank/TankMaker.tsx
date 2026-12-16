"use client";

import { useEffect, useRef, useState } from "react";
import { DEFAULT_TANK_CONFIG, DEFAULT_TANK_NAME, isDefaultConfig, tankTitle, type TankConfig } from "@/lib/tank/config";
import type { TankJellyfish } from "@/lib/tank/page-data";
import { loadTank, saveTank, TANK_STORAGE_KEY } from "@/lib/tank/storage";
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
  // 利用者が操作したあとだけ保存する。復元しただけでは書き戻さない。
  // (古いカタログで開いたときに、見えなかった種を保存から消してしまうのと、
  //  別タブで消した保存を、操作していないタブが書き戻すのを防ぐ)
  const touched = useRef(false);
  // まだ書いていない最新の状態。デバウンス中に画面を離れても取りこぼさないために持つ
  const pending = useRef<{ picks: Picks; config: TankConfig } | null>(null);
  // 図鑑に出ていない種(読み込んだ保存にだけある)。画面には出さず、保存するときに残す
  const hidden = useRef<Picks>({});
  // 図鑑に出ていない種が保存に残っているか(表示用。0 匹でも「ぜんぶ外す」で保存を消せるようにする)
  const [leftover, setLeftover] = useState(false);
  // 保存して、0 匹なら(保存が消えるので)見えない種の記憶も捨てる
  const persist = (state: { picks: Picks; config: TankConfig }) => {
    saveTank(state, hidden.current);
    if (totalOf(state.picks) === 0) {
      hidden.current = {};
      setLeftover(false);
    }
  };
  useEffect(() => {
    const known = slugKey ? slugKey.split(",") : [];
    const apply = () => {
      const saved = loadTank(known);
      // 保存から読み直した値は、書き戻さない
      touched.current = false;
      pending.current = null;
      hidden.current = saved.hidden;
      setLeftover(Object.keys(saved.hidden).length > 0);
      setPicks(saved.picks);
      setConfig(saved.config);
    };
    apply();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage は表示後にしか読めない
    setRestored(true);
    // 別のタブで保存が変わった(「ぜんぶ外す」を含む)ら、このタブの中身も追いつかせる
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === TANK_STORAGE_KEY) apply();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [slugKey]);
  const editPicks = (fn: (p: Picks) => Picks) => {
    touched.current = true;
    setPicks(fn);
  };
  const editConfig = (patch: Partial<TankConfig>) => {
    touched.current = true;
    setConfig((c) => ({ ...c, ...patch }));
  };
  // 「ぜんぶ外す」は、選んだクラゲだけでなく、設定と水槽の名前も初期に戻す
  const clearAll = () => {
    touched.current = true;
    // 図鑑に出ていない種も消す。すぐ選び直すと空の保存が走らず、古い hidden が新しい選択に混ざる
    hidden.current = {};
    setLeftover(false);
    setPicks({});
    setConfig(DEFAULT_TANK_CONFIG);
  };
  useEffect(() => {
    if (!restored || !touched.current) return;
    const snapshot = { picks, config };
    pending.current = snapshot;
    // 設定の連打で毎回書かないよう、少し待ってから保存する
    const t = setTimeout(() => {
      // 別タブの変更を読み込み直した(pending を捨てた)あとは、古い状態を書き戻さない
      if (pending.current !== snapshot) return;
      persist(snapshot);
      pending.current = null;
    }, 300);
    return () => clearTimeout(t);
  }, [picks, config, restored]);
  useEffect(() => {
    const flush = () => {
      if (!pending.current) return;
      persist(pending.current);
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
          onAdd={(slug) => editPicks((p) => add(p, slug))}
          onRemove={(slug) => editPicks((p) => remove(p, slug))}
          onClear={clearAll}
          canClear={!empty || leftover || !isDefaultConfig(config)}
          onNext={() => setStep("tank")}
        />
      ) : current === "tank" ? (
        <SetupStep
          picks={picks}
          order={order}
          names={names}
          config={config}
          onChange={editConfig}
          onWatch={() => setStep("watch")}
          onBack={() => setStep("pick")}
        />
      ) : (
        <WatchStep
          jellyfishes={jellyfishes}
          picks={picks}
          config={config}
          onChange={editConfig}
          onBack={() => setStep("tank")}
        />
      )}
    </>
  );
}

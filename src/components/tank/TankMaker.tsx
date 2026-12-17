"use client";

import { useEffect, useRef, useState } from "react";
import { DEFAULT_TANK_CONFIG, DEFAULT_TANK_NAME, isDefaultConfig, tankTitle, type TankConfig } from "@/lib/tank/config";
import type { TankJellyfish } from "@/lib/tank/page-data";
import { readSnapshot, saveTank, TANK_GENERATION_KEY, TANK_STORAGE_KEY } from "@/lib/tank/storage";
import { add, remove, totalOf, type Picks } from "@/lib/tank/selection";
import { PickStep } from "./PickStep";
import { SetupStep } from "./SetupStep";
import { TankShare } from "./TankShare";
import { WatchStep } from "./WatchStep";

export type TankStep = "pick" | "tank" | "watch";

/** まだ保存していない操作。別タブが先に保存していたとき、新しい保存の上でやり直すために覚えておく(#112) */
type Op = { kind: "picks"; fn: (p: Picks) => Picks } | { kind: "config"; patch: Partial<TankConfig> } | { kind: "clear" };

// ページを離れるときの保存で、別タブとの衝突をやり直す最大の回数
const FLUSH_RETRIES = 3;

// short はスマホ幅だけで使う短い文言(CSS で出し分け。PC 幅は long のまま)
const STEPS: readonly { key: TankStep; long: string; short: string }[] = [
  { key: "pick", long: "クラゲをえらぶ", short: "えらぶ" },
  { key: "tank", long: "水槽をととのえる", short: "ととのえる" },
  { key: "watch", long: "ながめる", short: "ながめる" },
];

/** 水槽づくり全体(#93)。手順の切り替えと、選んだクラゲの状態を持つ。 */
/** shareBase は、共有リンクの元になるサイトの URL(`siteUrl()`)。渡さなければ共有ボタンを出さない。 */
export function TankMaker({ jellyfishes, shareBase }: { jellyfishes: readonly TankJellyfish[]; shareBase?: string }) {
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
  // このタブが最後に読んだか書いた保存の世代。保存のとき、これより新しい保存が別タブにあれば、上書きしない
  const baseGen = useRef(0);
  // 図鑑の slug(保存を読み直すときに使う)
  const known = useRef<string[]>([]);
  // 保存していない操作(保存できたら空にする)
  const ops = useRef<Op[]>([]);
  // このタブが読み込んだか書いた水槽の文字列。storage イベントが、すでに表示している保存の知らせかどうかを見分けるのに使う
  const loadedRaw = useRef<string | null>(null);
  // 保存して、0 匹なら(空の記録になるので)見えない種の記憶も捨てる。
  // conflict: 別タブが先に保存していて書けなかった。unavailable: 保存できなかった(操作の記録は、まだ捨てない)
  const persist = (state: { picks: Picks; config: TankConfig }): "saved" | "conflict" | "unavailable" => {
    const result = saveTank(state, hidden.current, baseGen.current);
    if (!result.ok) return result.reason;
    baseGen.current = result.gen;
    loadedRaw.current = result.raw;
    ops.current = [];
    if (totalOf(state.picks) === 0) {
      hidden.current = {};
      setLeftover(false);
    }
    return "saved";
  };
  // 保存を読み直し、まだ保存していない操作を、その上でやり直す。
  // 別タブの保存が新しいとき(保存の衝突、storage イベント)に使う。
  // 古い「ぜんぶ外す」は、別タブの新しい水槽を消さないよう捨てる。名前の変更や匹数の追加は、新しい状態に重ねる。
  const rebase = () => {
    const { tank: saved, gen, raw } = readSnapshot(known.current);
    baseGen.current = gen;
    loadedRaw.current = raw;
    hidden.current = saved.hidden;
    setLeftover(Object.keys(saved.hidden).length > 0);
    const lastClear = ops.current.map((o) => o.kind).lastIndexOf("clear");
    const redo = ops.current.slice(lastClear + 1);
    let nextPicks = saved.picks;
    let nextConfig = saved.config;
    for (const o of redo) {
      if (o.kind === "picks") nextPicks = o.fn(nextPicks);
      else if (o.kind === "config") nextConfig = { ...nextConfig, ...o.patch };
    }
    ops.current = redo;
    // やり直す操作がなければ、読み直した値は書き戻さない。あれば、画面に反映される前にページを離れても書けるよう、すぐ保存待ちにする
    touched.current = redo.length > 0;
    pending.current = redo.length > 0 ? { picks: nextPicks, config: nextConfig } : null;
    setPicks(nextPicks);
    setConfig(nextConfig);
    return { picks: nextPicks, config: nextConfig, redo: redo.length > 0 };
  };
  useEffect(() => {
    known.current = slugKey ? slugKey.split(",") : [];
    rebase();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage は表示後にしか読めない
    setRestored(true);
    // 別のタブで保存が変わった(「ぜんぶ外す」を含む)ら、このタブの中身も追いつかせる
    const onStorage = (e: StorageEvent) => {
      if (e.key !== null && e.key !== TANK_STORAGE_KEY && e.key !== TANK_GENERATION_KEY) return;
      // すでに表示している保存と同じなら、新しい保存ではなく、遅れて届いた知らせ。読み直すと、その間に押した
      // 「ぜんぶ外す」を古い操作として捨ててしまう(保存のたびに世代が変わるので、新版のタブの保存は同じ文字列にならない)。
      // 旧版のタブが同じ内容を保存し直すと、水槽は同じまま別キーの世代だけが進む。世代だけ追いつかせる
      // (世代を先に読む。確かめるあいだに別タブが保存しても、古い世代が残り、次の保存で衝突に気づける)
      const { gen, raw } = readSnapshot(known.current);
      if (e.key !== null && raw === loadedRaw.current) {
        baseGen.current = Math.max(baseGen.current, gen);
        return;
      }
      rebase();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [slugKey]);
  const editPicks = (fn: (p: Picks) => Picks) => {
    touched.current = true;
    ops.current.push({ kind: "picks", fn });
    setPicks(fn);
  };
  const editConfig = (patch: Partial<TankConfig>) => {
    touched.current = true;
    ops.current.push({ kind: "config", patch });
    setConfig((c) => ({ ...c, ...patch }));
  };
  // 「ぜんぶ外す」は、選んだクラゲだけでなく、設定と水槽の名前も初期に戻す
  const clearAll = () => {
    touched.current = true;
    ops.current.push({ kind: "clear" });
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
      // 別タブが先に保存していたら、書かずに読み直す(やり直す操作があれば、状態が変わって、またここへ来る)
      const result = persist(snapshot);
      if (result === "conflict") {
        rebase();
        return;
      }
      // 保存できなかったときは、保存待ちを残す(書けるようになってから、ページを離れるときに保存できる)
      if (result === "saved") pending.current = null;
    }, 300);
    return () => clearTimeout(t);
  }, [picks, config, restored]);
  useEffect(() => {
    const flush = () => {
      if (!pending.current) return;
      let result = persist(pending.current);
      // 画面を離れるので、待たずにやり直した状態をすぐ保存する。やり直しの間にも別タブが保存したら、限られた回数だけ重ねてやり直す
      for (let i = 0; i < FLUSH_RETRIES && result === "conflict"; i++) {
        const next = rebase();
        if (!next.redo) {
          result = "saved";
          break;
        }
        result = persist(next);
      }
      // 保存できなかった操作は、保存待ちに残す(画面が残る場合は、次のタイマーや離脱で、もう一度書ける)
      if (result === "saved") pending.current = null;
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
            <span className="tk-long">{s.long}</span>
            <span className="tk-short">{s.short}</span>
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
          share={shareBase ? <TankShare base={shareBase} picks={picks} config={config} catalog={jellyfishes} /> : undefined}
        />
      )}
    </>
  );
}

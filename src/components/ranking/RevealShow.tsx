"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Jellyfish } from "@/components/jellyfish/Jellyfish";
import { delayBefore, type RevealGroup } from "@/lib/ranking/reveal";

/** 泡の位置・大きさ・出だしの遅れ。CSS の calc() は剰余(%)を使えないので、ここで計算して渡す */
const BUBBLES = Array.from({ length: 24 }, (_, n) => ({
  n,
  x: `${n * 4.2}%`,
  size: `${10 + ((n * 7) % 5) * 6}px`,
  delay: `${((n * 7) % 12) * 0.08}s`,
}));

const votesText = (n: number) => `${n.toLocaleString("ja-JP")} 票`;
const announce = (g: RevealGroup) => `第${g.rank}位、${g.items.map((i) => `${i.name}、${votesText(i.votes)}`).join("。")}`;

const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";
/** 設定が途中で変わったら、ボタンの出し入れもそれに合わせる */
function subscribeMotion(onChange: () => void) {
  if (typeof window.matchMedia !== "function") return () => {};
  const mq = window.matchMedia(REDUCE_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
/** 動きを減らす設定なら演出を出さない。サーバーと最初の描画では出さない(JS がなくても結果はそのまま見える) */
function useCanReveal(): boolean {
  return useSyncExternalStore(
    subscribeMotion,
    () => typeof window.matchMedia === "function" && !window.matchMedia(REDUCE_QUERY).matches,
    () => false,
  );
}

/** 終わった回の結果発表。ボタンを押すと、第10位から順に自動でめくる。第1位は泡があふれる。 */
export function RevealShow({ title, groups }: { title: string; groups: RevealGroup[] }) {
  const canReveal = useCanReveal();
  const dialogRef = useRef<HTMLDialogElement>(null);
  // 出し終えた組の数。null は閉じているとき
  const [shown, setShown] = useState<number | null>(null);

  useEffect(() => {
    if (shown === null || shown >= groups.length) return;
    const timer = setTimeout(() => setShown(shown + 1), delayBefore(groups, shown));
    return () => clearTimeout(timer);
  }, [shown, groups]);

  if (!canReveal || groups.length === 0) return null;

  const start = () => {
    setShown(0);
    dialogRef.current?.showModal();
  };
  const done = shown !== null && shown >= groups.length;
  const revealed = shown === null ? [] : groups.slice(0, shown);
  const latest = revealed.at(-1);
  const firstShown = latest?.rank === 1;

  return (
    <>
      <button type="button" className="btn btn-main reveal-start" onClick={start}>
        結果発表を見る
        <span className="sr-only">(第{groups[0].rank}位から順に発表します)</span>
      </button>
      <dialog
        ref={dialogRef}
        className="reveal-dialog"
        aria-labelledby="reveal-title"
        onClose={() => setShown(null)}
      >
        <h2 id="reveal-title" className="reveal-title">
          {title} 結果発表
        </h2>
        {/* 発表を読み上げる(新しく出た順位だけ) */}
        <p className="sr-only" aria-live="polite">
          {latest ? announce(latest) : ""}
        </p>
        {firstShown ? (
          <div className="reveal-bubbles" aria-hidden="true">
            {BUBBLES.map((b) => (
              <i
                key={b.n}
                style={{ ["--x" as string]: b.x, ["--size" as string]: b.size, ["--delay" as string]: b.delay }}
              />
            ))}
          </div>
        ) : null}
        <ol className="reveal-list" role="list" aria-label="発表された順位">
          {/* 新しく出た順位(高い順位)を上に積む */}
          {[...revealed].reverse().map((g) => (
            <li key={g.rank} className={`reveal-row${g.rank === 1 ? " is-first" : ""}${g === latest ? " is-new" : ""}`}>
              <span className="reveal-rank">第{g.rank}位</span>
              <span className="reveal-names">
                {g.items.map((i) => (
                  <span key={i.id} className="reveal-item">
                    {g.rank === 1 ? (
                      <span className="reveal-art" aria-hidden="true">
                        <Jellyfish color={i.color} tentacles={5} blush width={72} />
                      </span>
                    ) : (
                      <span className="detail-related-dot" style={{ background: i.color }} aria-hidden="true" />
                    )}
                    <span className="reveal-name">{i.name}</span>
                    <span className="reveal-votes">{votesText(i.votes)}</span>
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ol>
        {!done && shown !== null && groups[shown]?.rank === 1 ? (
          <p className="reveal-wait" aria-hidden="true">
            いよいよ第1位は…
          </p>
        ) : null}
        <div className="reveal-actions">
          {done ? (
            <button type="button" className="btn btn-main" onClick={() => dialogRef.current?.close()}>
              とじる
            </button>
          ) : (
            <button type="button" className="btn btn-sub" onClick={() => setShown(groups.length)}>
              すべて表示
            </button>
          )}
        </div>
      </dialog>
    </>
  );
}

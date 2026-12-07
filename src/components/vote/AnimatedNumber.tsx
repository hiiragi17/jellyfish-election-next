"use client";

import { useEffect, useRef, useState } from "react";

const DURATION_MS = 500;

/** 数字が変わると、ぱらぱらとカウントアップする。動きを減らす設定のときは、すぐ切り替える。 */
export function AnimatedNumber({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const fromRef = useRef(value);

  useEffect(() => {
    const from = fromRef.current;
    if (from === value) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    // 動きを減らす設定のときは、待たずに最後の数字へ(次のフレームで切り替わる)
    const duration = reduce ? 0 : DURATION_MS;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = duration === 0 ? 1 : Math.min(1, (now - start) / duration);
      const current = Math.round(from + (value - from) * t);
      setShown(current);
      if (t < 1) frame = requestAnimationFrame(tick);
      else fromRef.current = value;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  // 画面にはカウントアップの途中の数字を、読み上げには最終の数字だけを渡す
  return (
    <>
      <span aria-hidden="true">{shown.toLocaleString("ja-JP")}</span>
      <span className="sr-only">{value.toLocaleString("ja-JP")}</span>
    </>
  );
}

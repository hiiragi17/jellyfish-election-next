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
    const reduceQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      // 途中で「動きを減らす」設定に変わったら、その場で最後の数字にする
      const t = reduceQuery?.matches ? 1 : Math.min(1, (now - start) / DURATION_MS);
      const current = Math.round(from + (value - from) * t);
      // 画面に出ている数字を覚えておく(途中で次の変化が来ても、そこから数え直せる)
      fromRef.current = current;
      setShown(current);
      if (t < 1) frame = requestAnimationFrame(tick);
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

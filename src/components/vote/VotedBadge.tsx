"use client";

import { useMemo, useSyncExternalStore } from "react";
import { votedTodayStore, type VotedToday } from "@/lib/vote/voted-today";

/**
 * 「きょう、このクラゲに N 票入れたよ」の印(#141)。ランキングのカードや行に置く。
 * 記録は、このブラウザに覚えた目安(投票ページの印と同じもの。#139)。入れていなければ、何も出さない。
 * サーバーの描画では何も出さず、ブラウザで読み直す(食い違いを避ける)。
 */
export function VotedBadge({ jellyfishId, className = "" }: { jellyfishId: number; className?: string }) {
  const json = useSyncExternalStore(votedTodayStore.subscribe, votedTodayStore.getSnapshot, votedTodayStore.getServerSnapshot);
  const counts = useMemo(() => JSON.parse(json) as VotedToday, [json]);
  const n = counts[jellyfishId];
  if (!n) return null;
  return (
    <span className={`voted-badge ${className}`.trim()}>
      きょう <strong>{n}</strong> 票、入れたよ
    </span>
  );
}

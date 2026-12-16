"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { groupLabel } from "@/lib/tank/filters";
import type { TankJellyfish } from "@/lib/tank/page-data";

/**
 * クラゲの紹介カード(#95)。開いたらフォーカスがここへ移る。閉じる処理(Esc・フォーカスを戻す)は呼び出し側。
 * 水槽の中に置くときは `.tk-focus`、まるい水槽では外に置くので `.tk-focus tk-focus-out`。
 */
export function FocusCard({ jellyfish, outside, focusKey, onClose }: { jellyfish: TankJellyfish; outside?: boolean; focusKey: number; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, [jellyfish.slug, focusKey]);

  const group = groupLabel(jellyfish.taxClass);
  return (
    <div ref={ref} tabIndex={-1} role="dialog" aria-label={jellyfish.name} className={outside ? "tk-focus tk-focus-out" : "tk-focus"}>
      <div className="tk-focus-head">
        <strong className="tk-focus-name">{jellyfish.name}</strong>
        {group && <span className="tk-focus-group">{group}</span>}
      </div>
      <p className="tk-focus-text">{jellyfish.summary}</p>
      <div className="tk-focus-actions">
        <Link className="btn btn-main tk-focus-btn" href={`/vote/${jellyfish.slug}`}>
          このクラゲに投票する
        </Link>
        <button type="button" className="btn tk-focus-btn tk-focus-close" onClick={onClose}>
          閉じる
        </button>
      </div>
    </div>
  );
}

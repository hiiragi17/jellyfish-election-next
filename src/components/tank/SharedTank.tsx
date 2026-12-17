"use client";

import Link from "next/link";
import { useState } from "react";
import { tankTitle, type TankConfig } from "@/lib/tank/config";
import type { TankJellyfish } from "@/lib/tank/page-data";
import type { Picks } from "@/lib/tank/selection";
import { WatchStep } from "./WatchStep";

/**
 * 共有リンクで開いた水槽(#101)。「ながめる」だけの読み取り専用。
 * 速さ・名前表示の切り替えはこの画面の中だけで、見た人の保存済みの水槽(localStorage)には触らない。
 */
export function SharedTank({ jellyfishes, picks, config: initial }: { jellyfishes: readonly TankJellyfish[]; picks: Picks; config: TankConfig }) {
  const [config, setConfig] = useState(initial);
  return (
    <>
      <h1 className="vote-title">{tankTitle(config.name)}</h1>
      <p className="vote-lead">共有された水槽です。クラゲを押すと紹介が出ます。</p>
      <WatchStep
        jellyfishes={jellyfishes}
        picks={picks}
        config={config}
        onChange={(patch) => setConfig((c) => ({ ...c, ...patch }))}
        action={
          <Link href="/tank" className="btn btn-main">
            自分もつくる
          </Link>
        }
      />
    </>
  );
}

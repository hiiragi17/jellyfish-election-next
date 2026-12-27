"use client";

import Link from "next/link";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { SpeciesKurage } from "@/components/jellyfish/SpeciesKurage";
import { FORTUNES, draw, jstYear, omikujiStore, parseDraw } from "@/lib/omikuji/omikuji";

export type OmikujiJellyfish = { slug: string; name: string; summary: string };

export type OmikujiProps = {
  jellyfishes: OmikujiJellyfish[];
  /** 開催中の回があるか。なければ、投票ではなく詳細ページへ案内する */
  votingOpen: boolean;
  /** サーバーの描画で使う今年(ブラウザでは端末の時刻から出し直す) */
  serverYear: string;
};

/** おみくじを引いて、今年の相棒クラゲと運勢を出し、投票へつなぐ。 */
export function Omikuji({ jellyfishes, votingOpen, serverYear }: OmikujiProps) {
  const year = useSyncExternalStore(omikujiStore.subscribe, () => jstYear(Date.now()), () => serverYear);
  const raw = useSyncExternalStore(omikujiStore.subscribe, omikujiStore.getSnapshot, () => null);
  const slugs = jellyfishes.map((j) => j.slug);
  const result = parseDraw(raw, year, slugs);
  const partner = result && jellyfishes.find((j) => j.slug === result.slug);

  // 引いたボタンは消えるので、結果の見出しへ移る(読み上げ・キーボードの位置を失わない)。開き直したときは移さない
  const heading = useRef<HTMLHeadingElement>(null);
  const drawn = useRef(false);
  useEffect(() => {
    if (drawn.current && partner) {
      drawn.current = false;
      heading.current?.focus();
    }
  }, [partner]);

  function onDraw() {
    drawn.current = true;
    omikujiStore.save(draw(slugs, jstYear(Date.now())), slugs);
  }

  if (!result || !partner) {
    return (
      <div className="card omikuji-card">
        <p className="omikuji-year">{year}年の運試し</p>
        <button type="button" className="btn btn-main" onClick={onDraw}>
          おみくじを引く
        </button>
      </div>
    );
  }

  const fortune = FORTUNES[result.fortune];
  return (
    <div className="card omikuji-card">
      <h2 ref={heading} tabIndex={-1} className="omikuji-rank">
        <span className="omikuji-year">{year}年の運勢</span>
        {fortune.rank}
      </h2>
      <p className="omikuji-message">{fortune.message}</p>
      <SpeciesKurage slug={partner.slug} width={160} />
      <p className="omikuji-year">今年の相棒クラゲ</p>
      <p className="omikuji-name">{partner.name}</p>
      <p className="omikuji-message">{partner.summary}</p>
      <Link className="btn btn-main" href={`/vote/${partner.slug}`}>
        {votingOpen ? "相棒に投票する" : "相棒のことを見る"}
      </Link>
      <p className="omikuji-note">この端末では、{year}年のあいだ同じ結果が出ます。</p>
    </div>
  );
}

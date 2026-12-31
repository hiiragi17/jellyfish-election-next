"use client";

import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import { SpeciesKurage } from "@/components/jellyfish/SpeciesKurage";
import { OmikujiEffects } from "@/components/omikuji/OmikujiEffects";
import { ShareButtons } from "@/components/share/ShareButtons";
import { FORTUNES, LUCKY_SPOT_PARTS, draw, jstYear, type Draw } from "@/lib/omikuji/omikuji";
import { encodeResult } from "@/lib/omikuji/result";
import { voiceOf } from "@/lib/omikuji/voices";
import { omikujiShareText } from "@/lib/share/share";

// 引く前のかざり。OGP の表紙と同じ3匹
const WAITING_SLUGS = ["kabutokurage", "mizukurage", "akakurage"] as const;

export type OmikujiJellyfish = { slug: string; name: string; summary: string };

export type OmikujiProps = {
  jellyfishes: OmikujiJellyfish[];
  /** 開催中の回があるか。なければ、投票ではなく詳細ページへ案内する */
  votingOpen: boolean;
  /** このページの絶対 URL。共有では、後ろに結果を付ける */
  shareUrl: string;
};

/** おみくじを引いて、相棒クラゲと運勢を出し、投票へつなぐ。何度でも引ける。 */
export function Omikuji({ jellyfishes, votingOpen, shareUrl }: OmikujiProps) {
  const [result, setResult] = useState<Draw | null>(null);
  // 引くたびに演出を最初から流すための番号
  const [count, setCount] = useState(0);
  const partner = result && jellyfishes.find((j) => j.slug === result.slug);

  // 引くたびに結果の見出しへ移る(読み上げ・キーボードの位置を失わず、同じ運勢でも新しい結果だと分かる)
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (result) heading.current?.focus();
  }, [result]);

  function onDraw() {
    setCount((n) => n + 1);
    setResult(
      draw(
        jellyfishes.map((j) => j.slug),
        jstYear(Date.now()),
        result?.slug,
      ),
    );
  }

  if (!result || !partner) {
    return (
      <div className="card omikuji-card">
        <div className="omikuji-waiting" aria-hidden="true">
          {WAITING_SLUGS.map((slug) => (
            <SpeciesKurage key={slug} slug={slug} width={80} />
          ))}
        </div>
        <p className="omikuji-year">今年の運試し</p>
        <button type="button" className="btn btn-main" onClick={onDraw}>
          おみくじを引く
        </button>
      </div>
    );
  }

  const fortune = FORTUNES[result.fortune];
  const special = fortune.rank === "大吉";
  return (
    <div key={count}>
      {/* カードの外に置く(カードの中だと、画面の外から始まって見えない) */}
      <OmikujiEffects special={special} />
      <div className={special ? "card omikuji-card is-special" : "card omikuji-card"}>
        <h2 ref={heading} tabIndex={-1} className="omikuji-rank">
          <span className="omikuji-year">{result.year}年の運勢</span>
          {fortune.rank}
        </h2>
        {special && <p className="omikuji-badge">クラゲの群れがお祝い中</p>}
        <p className="omikuji-message">{fortune.message}</p>
        <SpeciesKurage slug={partner.slug} width={160} className="omikuji-partner" />
        <p className="omikuji-year">今年の相棒クラゲ</p>
        <p className="omikuji-name">{partner.name}</p>
        <p className="omikuji-message">{partner.summary}</p>
        <p className="omikuji-year">相棒のひとこと</p>
        <p className="omikuji-voice">「{voiceOf(partner.slug)}」</p>
        <p className="omikuji-year">ラッキースポット</p>
        <p className="omikuji-spot">
          {/* 狭い幅では、名前の区切りで折り返す */}
          {LUCKY_SPOT_PARTS.map((part) => (
            <Fragment key={part}>
              {part}
              <wbr />
            </Fragment>
          ))}
        </p>
        <Link className="btn btn-main" href={`/vote/${partner.slug}`}>
          {votingOpen ? "相棒に投票する" : "相棒のことを見る"}
        </Link>
        <ShareButtons
          text={omikujiShareText({ year: result.year, rank: fortune.rank, name: partner.name })}
          url={`${shareUrl}/${encodeResult(result)}`}
          subject="おみくじの結果"
          className="omikuji-share"
        />
        <button type="button" className="btn btn-sub" onClick={onDraw}>
          もう一度引く
        </button>
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Jellyfish } from "@/components/jellyfish/Jellyfish";
import { getDb } from "@/lib/db";
import type { RankedJellyfish } from "@/lib/db/queries";
import { loadRankingPageData } from "@/lib/vote/page-data";

export const metadata: Metadata = { title: "開票結果 | クラゲ総選挙" };

// 票数は毎回その場で数える(ビルド時に作り置きしない)
export const dynamic = "force-dynamic";

const votesText = (n: number) => `${n.toLocaleString("ja-JP")} 票`;

function Crown() {
  return (
    <svg width="64" height="44" viewBox="0 0 64 44" aria-hidden="true">
      <path d="M6 38 L2 12 L18 24 L32 4 L46 24 L62 12 L58 38 Z" fill="#ffe38f" stroke="#fff6d0" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

function Podium({ first, others, open }: { first: RankedJellyfish; others: RankedJellyfish[]; open: boolean }) {
  return (
    <>
      <section className="card result-first" aria-label={`第${first.rank}位`}>
        <Crown />
        <div className="result-first-label">{open ? `第${first.rank}位` : `第${first.rank}位 センター`}</div>
        <div className="bob result-first-art" aria-hidden="true">
          <Jellyfish color={first.color} tentacles={5} blush />
        </div>
        <h2 className="result-first-name">
          <Link href={`/vote/${first.slug}`} className="vote-name-link">
            {first.name}
          </Link>
        </h2>
        <div className="result-first-votes">{votesText(first.votes)}</div>
      </section>
      {others.length > 0 && (
        <div className="result-pair">
          {others.map((j) => (
            <section key={j.id} className="card result-second">
              <div className="result-second-label">第{j.rank}位</div>
              <h2 className="result-second-name">
                <Link href={`/vote/${j.slug}`} className="vote-name-link">
                  {j.name}
                </Link>
              </h2>
              <div className="result-second-votes">{votesText(j.votes)}</div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}

export default async function RankingPage() {
  const data = await loadRankingPageData(getDb);

  if (data.status !== "ready") {
    return (
      <main className="vote-page">
        <h1 className="vote-title">開票結果</h1>
        <p className="vote-lead" role="status">
          {data.status === "empty"
            ? "まだ開票できる回がありません。"
            : "ただいま読み込めませんでした。少し待ってから、もう一度開いてね。"}
        </p>
      </main>
    );
  }

  const { election, open, items, total } = data;
  // 同票は同順位なので、配列の位置ではなく順位で分ける(3位が2人いれば、2人とも表彰台に載せる)
  const top = items.filter((i) => i.rank <= 3);
  const rest = items.filter((i) => i.rank > 3);
  const max = Math.max(1, ...items.map((i) => i.votes));

  return (
    <main className="vote-page result-page">
      <div className="result-head">
        <span className="result-badge">{election.title}</span>
        <h1 className="vote-title">開票結果</h1>
        <p className="vote-lead">
          {total === 0
            ? "まだ票が入っていません。"
            : open
              ? `いまの暫定順位です(全${total.toLocaleString("ja-JP")}票)。投票は受付中!`
              : `全${total.toLocaleString("ja-JP")}票の最終結果です。`}
        </p>
      </div>

      {total === 0 && items.length > 0 && (
        <ul className="detail-related result-candidates" role="list" aria-label="候補のクラゲ">
          {items.map((j) => (
            <li key={j.id}>
              <Link href={`/vote/${j.slug}`} className="card detail-related-link">
                <span className="detail-related-dot" style={{ background: j.color }} aria-hidden="true" />
                {j.name}
              </Link>
            </li>
          ))}
        </ul>
      )}

      {total > 0 && top.length > 0 && <Podium first={top[0]} others={top.slice(1)} open={open} />}

      {total > 0 && rest.length > 0 && (
        <ol className="card result-list" role="list">
          {rest.map((j) => (
            <li key={j.id} className="result-row">
              <span className="result-row-rank">{j.rank}位</span>
              <Link href={`/vote/${j.slug}`} className="result-row-name vote-name-link">
                {j.name}
              </Link>
              <span className="result-track" aria-hidden="true">
                <span className="result-bar" style={{ width: `${Math.round((j.votes / max) * 100)}%` }} />
              </span>
              <span className="result-row-votes">{votesText(j.votes)}</span>
            </li>
          ))}
        </ol>
      )}

      <div className="result-cta">
        <Link href="/vote" className="btn btn-main">
          {open ? "推しに投票する" : "次回の投票を待つ"}
        </Link>
      </div>
    </main>
  );
}

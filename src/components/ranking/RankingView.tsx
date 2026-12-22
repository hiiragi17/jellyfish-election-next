import Link from "next/link";
import { DaysToResult } from "@/components/election/DaysToResult";
import { SpeciesKurage } from "@/components/jellyfish/SpeciesKurage";
import { ShareButtons } from "@/components/share/ShareButtons";
import { VotedBadge } from "@/components/vote/VotedBadge";
import { revealGroups } from "@/lib/ranking/reveal";
import { RevealShow } from "./RevealShow";
import type { RankedJellyfish } from "@/lib/db/queries";
import { rankingPageUrl, resultShareText } from "@/lib/share/share";
import { siteUrl } from "@/lib/site";
import { rankingVersion } from "@/lib/vote/ranking-version";
import type { RankingPageData, RoundLink } from "@/lib/vote/page-data";

const votesText = (n: number) => `${n.toLocaleString("ja-JP")} 票`;

function Crown() {
  return (
    <svg width="64" height="44" viewBox="0 0 64 44" aria-hidden="true">
      <path d="M6 38 L2 12 L18 24 L32 4 L46 24 L62 12 L58 38 Z" fill="#ffe38f" stroke="#fff6d0" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

function Podium({ firsts, others, open }: { firsts: RankedJellyfish[]; others: RankedJellyfish[]; open: boolean }) {
  // 1位が同票なら、全員を1位のカードにする(センターと呼ぶのは1人のときだけ)
  const center = !open && firsts.length === 1;
  return (
    <>
      <div className="result-firsts">
        {firsts.map((first) => (
          <section key={first.id} className="card result-first" aria-label="第1位">
            <Crown />
            <div className="result-first-label">{center ? "第1位 センター" : "第1位"}</div>
            <div className="bob result-first-art" aria-hidden="true">
              <SpeciesKurage slug={first.slug} />
            </div>
            <h2 className="result-first-name">
              <Link href={`/vote/${first.slug}`} className="vote-name-link">
                {first.name}
              </Link>
            </h2>
            <div className="result-first-votes">{votesText(first.votes)}</div>
            {open && <VotedBadge jellyfishId={first.id} />}
          </section>
        ))}
      </div>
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
              {open && <VotedBadge jellyfishId={j.id} />}
            </section>
          ))}
        </div>
      )}
    </>
  );
}

/** 回の切り替え。いちばん新しい回は `/ranking`、それより前は `/ranking/<slug>`。 */
function RoundNav({ rounds, current }: { rounds: RoundLink[]; current: string }) {
  if (rounds.length < 2) return null;
  return (
    <nav className="result-rounds" aria-label="回の切り替え">
      <ul role="list">
        {rounds.map((r) => (
          <li key={r.slug}>
            <Link
              href={r.latest ? "/ranking" : `/ranking/${r.slug}`}
              className="result-round-link"
              aria-current={r.slug === current ? "page" : undefined}
            >
              {r.title}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** 開票結果の本体。`/ranking`(いちばん新しい回)と `/ranking/<slug>`(過去の回)で共通。 */
export function RankingView({ data }: { data: Exclude<RankingPageData, { status: "not_found" }> }) {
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

  const { election, open, daysToResult, items, total, rounds, voting } = data;
  // 同票は同順位なので、配列の位置ではなく順位で分ける(3位が2人いれば、2人とも表彰台に載せる)
  const firsts = items.filter((i) => i.rank === 1);
  const seconds = items.filter((i) => i.rank >= 2 && i.rank <= 3);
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
        {/* デプロイの前に作られたキャッシュには項目がないので、null でないかではなく、数かどうかで見る */}
        {typeof daysToResult === "number" && (
          <p className="home-note result-deadline">
            <DaysToResult days={daysToResult} />
          </p>
        )}
        {!open && total > 0 && <RevealShow title={election.title} groups={revealGroups(items)} />}
      </div>

      <RoundNav rounds={rounds} current={election.slug} />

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

      {total > 0 && firsts.length > 0 && <Podium firsts={firsts} others={seconds} open={open} />}

      {total > 0 && rest.length > 0 && (
        <ol className="card result-list" role="list">
          {rest.map((j) => (
            <li key={j.id} className="result-row">
              <span className="result-row-rank">{j.rank}位</span>
              <Link href={`/vote/${j.slug}`} className="result-row-name vote-name-link">
                {j.name}
              </Link>
              {open && <VotedBadge jellyfishId={j.id} className="result-row-mine" />}
              <span className="result-track" aria-hidden="true">
                <span className="result-bar" style={{ width: `${Math.round((j.votes / max) * 100)}%` }} />
              </span>
              <span className="result-row-votes">{votesText(j.votes)}</span>
            </li>
          ))}
        </ol>
      )}

      {total > 0 && firsts.length > 0 && (
        <section className="detail-share result-share" aria-labelledby="result-share-title">
          <h2 id="result-share-title" className="detail-h2">
            {open ? "途中経過を共有" : "結果を共有"}
          </h2>
          <ShareButtons
            text={resultShareText({ title: election.title, open, firstNames: firsts.map((f) => f.name) })}
            url={rankingPageUrl(siteUrl(), election.slug, rankingVersion(data))}
            subject={`${election.title}の${open ? "途中経過" : "結果"}`}
          />
        </section>
      )}

      <div className="result-cta">
        <Link href="/vote" className="btn btn-main">
          {voting ? "推しに投票する" : "次回の投票を待つ"}
        </Link>
      </div>
    </main>
  );
}

import Link from "next/link";
import { SpeciesKurage } from "@/components/jellyfish/SpeciesKurage";
import { VotedBadge } from "@/components/vote/VotedBadge";
import type { RankingPageData } from "@/lib/vote/page-data";

/** トップの TOP3。開票結果ページと同じ集計(開始済みの最新の回)から、上の3件だけ出す。 */
export function TopRanking({ data }: { data: RankingPageData }) {
  const ready = data.status === "ready" ? data : null;
  const heading = ready && !ready.open ? `${ready.election.title}の結果` : "いまの暫定ランキング";
  const top = ready && ready.total > 0 ? ready.items.slice(0, 3) : [];
  // 「センター」は投票が終わって、1位が1件に決まったときだけ
  const center = ready && !ready.open && top.filter((i) => i.rank === 1).length === 1;
  // ひとつ前の回があれば、その結果へのリンク(例: 第1回の結果はこちら)
  const previous = ready?.rounds[1];

  return (
    <section className="home-section" aria-labelledby="top-ranking">
      <h2 id="top-ranking" className="home-h2">
        {heading}
      </h2>
      {top.length > 0 ? (
        <>
          <ol className="rank-list">
            {top.map((item) => (
              <li key={item.id} className={`card rank rank-${Math.min(item.rank, 3)}`}>
                <div className="rank-label">
                  {item.rank === 1 && center ? "第1位 センター" : `第${item.rank}位`}
                </div>
                <div className="rank-art">
                  <SpeciesKurage slug={item.slug} />
                </div>
                <div className="rank-name">
                  <Link href={`/vote/${item.slug}`} className="vote-name-link">
                    {item.name}
                  </Link>
                </div>
                <div className="rank-votes">{item.votes.toLocaleString("ja-JP")} 票</div>
                {ready?.open && <VotedBadge jellyfishId={item.id} />}
              </li>
            ))}
          </ol>
          <p className="home-more">
            <Link href="/ranking">ランキングをすべて見る</Link>
          </p>
        </>
      ) : (
        <p className="home-sub">{emptyMessage(data)}</p>
      )}
      {previous && (
        <p className="home-more">
          <Link href={`/ranking/${previous.slug}`}>{previous.title}の結果はこちら</Link>
        </p>
      )}
    </section>
  );
}

function emptyMessage(data: RankingPageData): string {
  if (data.status === "unavailable") return "いまはランキングを読み込めません。時間をおいて、もう一度見てね。";
  if (data.status !== "ready") return "投票が始まると、ここにランキングが出ます。";
  return data.open ? "まだ票が入っていません。最初の1票を入れてみよう。" : "この回は票が入りませんでした。";
}

import { Jellyfish } from "@/components/jellyfish/Jellyfish";
import { SAMPLE_TOP3 } from "@/lib/sample-ranking";

export function TopRanking() {
  return (
    <section className="home-section" aria-labelledby="top-ranking">
      <h2 id="top-ranking" className="home-h2">
        いまの暫定ランキング
      </h2>
      <p className="home-sub">※ 数字はサンプルです</p>
      <ol className="rank-list">
        {SAMPLE_TOP3.map(({ rank, name, votes, color }) => (
          <li key={rank} className={`card rank rank-${rank}`}>
            <div className="rank-label">{rank === 1 ? "第1位 センター" : `第${rank}位`}</div>
            <div className="rank-art">
              <Jellyfish color={color} tentacles={3} />
            </div>
            <div className="rank-name">{name}</div>
            <div className="rank-votes">{votes.toLocaleString("ja-JP")} 票</div>
          </li>
        ))}
      </ol>
    </section>
  );
}

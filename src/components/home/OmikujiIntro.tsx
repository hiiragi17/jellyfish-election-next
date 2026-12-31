import Link from "next/link";
import { SpeciesKurage } from "@/components/jellyfish/SpeciesKurage";

// 絵はかざり。OGP の表紙と同じ3匹
const ART_SLUGS = ["kabutokurage", "mizukurage", "akakurage"] as const;

/** トップの「クラゲおみくじ」への入り口。見た目は水槽の紹介と同じ。 */
export function OmikujiIntro() {
  return (
    <section className="home-section" aria-labelledby="omikuji-intro">
      <div className="card tank-intro">
        <div className="tank-intro-art" aria-hidden="true">
          {ART_SLUGS.map((slug) => (
            <SpeciesKurage key={slug} slug={slug} />
          ))}
        </div>
        <div className="tank-intro-text">
          <h2 id="omikuji-intro" className="home-h2">
            クラゲおみくじ
          </h2>
          <p className="tank-intro-body">今年の相棒クラゲと運勢を占おう。相棒が決まったら、投票で応援できます。</p>
          <Link className="btn btn-main" href="/omikuji">
            おみくじのページへ
          </Link>
        </div>
      </div>
    </section>
  );
}

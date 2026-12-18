import Link from "next/link";
import { SpeciesKurage } from "@/components/jellyfish/SpeciesKurage";
import { MAX_TOTAL } from "@/lib/tank/selection";

// 絵はかざり。水槽づくりに実在するクラゲの形(slug)から選ぶ
const ART_SLUGS = ["akakurage", "amakusakurage", "asagaokurage"] as const;

/** トップの「水槽をつくる」の紹介(#133)。ヘッダーのメニューの中にしかなかった水槽への入り口を、トップにも出す。 */
export function TankIntro() {
  return (
    <section className="home-section" aria-labelledby="tank-intro">
      <div className="card tank-intro">
        <div className="tank-intro-art" aria-hidden="true">
          {ART_SLUGS.map((slug) => (
            <SpeciesKurage key={slug} slug={slug} />
          ))}
        </div>
        <div className="tank-intro-text">
          <h2 id="tank-intro" className="home-h2">
            自分だけの水槽を
            <wbr />
            つくろう
          </h2>
          <p className="tank-intro-body">
            好きなクラゲを最大{MAX_TOTAL}匹まで選んで、水槽に入れてながめよう。投票しなくても、登録なしで使えます。
          </p>
          <Link className="btn btn-main" href="/tank">
            水槽をつくる
          </Link>
        </div>
      </div>
    </section>
  );
}

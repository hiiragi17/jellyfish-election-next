import type { Metadata } from "next";
import Link from "next/link";
import { Jellyfish } from "@/components/jellyfish/Jellyfish";
import { getDb } from "@/lib/db";
import { loadZukanPageData } from "@/lib/zukan/page-data";

export const metadata: Metadata = {
  title: "クラゲ図鑑",
  description: "クラゲ総選挙に出ているクラゲを、分類(綱)ごとに紹介します。",
};

// クラゲが増えたら載せたいので、ビルド時に作り置きしない
export const dynamic = "force-dynamic";

/** クラゲ図鑑。全種を綱ごとにまとめ、詳細ページへつなぐ(票数・投票ボタンは投票一覧に任せる)。 */
export default async function ZukanPage() {
  const data = await loadZukanPageData(getDb);

  return (
    <main className="vote-page zukan-page">
      <h1 className="vote-title">クラゲ図鑑</h1>
      {data.status === "unavailable" ? (
        <p className="vote-lead" role="status">
          ただいま読み込めませんでした。少し待ってから、もう一度開いてね。
        </p>
      ) : (
        <>
          <p className="vote-lead">
            総選挙に出ている {data.total} 種のクラゲを、分類(綱)ごとに並べました。名前を押すと、くわしい説明が見られます。
          </p>
          <nav className="zukan-toc" aria-label="分類">
            <ul>
              {data.groups.map((g) => (
                <li key={g.key}>
                  <a href={`#${g.key}`}>
                    {g.key}
                    <span className="zukan-toc-count">{g.items.length}種</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          {data.groups.map((g) => (
            <section key={g.key} id={g.key} className="zukan-group" aria-labelledby={`${g.key}-heading`}>
              <h2 id={`${g.key}-heading`} className="zukan-heading">
                {g.key}
                {g.phylum && <span className="zukan-phylum">{g.phylum}</span>}
              </h2>
              <ul className="zukan-grid">
                {g.items.map((j) => (
                  <li key={j.id} className="card zukan-card">
                    <Jellyfish color={j.color} width={56} tentacles={3} animate={false} className="zukan-icon" />
                    <div className="zukan-body">
                      <h3 className="zukan-name">
                        <Link href={`/vote/${j.slug}`} className="zukan-link">
                          {j.name}
                        </Link>
                      </h3>
                      {j.scientificName && (
                        <p className="zukan-sci" lang="la">
                          {j.scientificName}
                        </p>
                      )}
                      <p className="zukan-summary">{j.summary}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </main>
  );
}

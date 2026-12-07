import { cache } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Jellyfish } from "@/components/jellyfish/Jellyfish";
import { VoteList } from "@/components/vote/VoteList";
import { getDb } from "@/lib/db";
import type { Jellyfish as JellyfishRow } from "@/lib/db/schema";
import { loadDetailPageData } from "@/lib/vote/page-data";

// 票数は毎回その場で数える(ビルド時に作り置きしない)
export const dynamic = "force-dynamic";

/** generateMetadata とページ本体が同じ slug で呼ぶので、1リクエスト内では1回だけ取る(リクエストをまたいでは取り直す) */
const getDetail = cache((slug: string) => loadDetailPageData(getDb, slug));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await getDetail(slug);
  return { title: data.status === "found" ? `${data.jellyfish.name} | クラゲ総選挙` : "クラゲ | クラゲ総選挙" };
}

/** 分類(分かっている項目だけ出す) */
function taxonomyRows(j: JellyfishRow): [string, string][] {
  const rows: [string, string | null][] = [
    ["学名", j.scientificName],
    ["門", j.phylum],
    ["綱", j.taxClass],
    ["目", j.taxOrder],
    ["科", j.family],
    ["属", j.genus],
    ["生息地", j.habitat],
  ];
  return rows.filter((r): r is [string, string] => Boolean(r[1]));
}

export default async function JellyfishDetailPage({ params }: Props) {
  const { slug } = await params;
  const data = await getDetail(slug);
  if (data.status === "not_found") notFound();
  if (data.status === "unavailable") {
    return (
      <main className="vote-page">
        <p className="vote-lead" role="status">
          ただいま読み込めませんでした。少し待ってから、もう一度開いてね。
        </p>
      </main>
    );
  }

  const { jellyfish: j, related, current } = data;
  const rows = taxonomyRows(j);

  return (
    <main className="vote-page detail-page">
      <p className="detail-back">
        <Link href="/vote">← 投票一覧にもどる</Link>
      </p>
      <div className="card detail-hero" style={{ background: `linear-gradient(135deg, ${j.color}, #5a56c9)` }}>
        {j.imageFile ? (
          <Image
            src={`/jellyfish/${j.imageFile}`}
            alt={j.imageAlt ?? j.name}
            fill
            priority
            sizes="(max-width: 900px) 100vw, 900px"
            className="vote-photo-img"
          />
        ) : (
          <Jellyfish color={j.color} tentacles={3} width={180} />
        )}
      </div>
      <h1 className="vote-title detail-name">{j.name}</h1>
      <p className="vote-lead">{j.summary}</p>

      {current ? (
        <section className="detail-vote" aria-labelledby="detail-vote-title">
          <h2 id="detail-vote-title" className="detail-h2">
            {current.election.title}
            <span className="detail-rank">いま {current.rank} 位</span>
          </h2>
          <VoteList
            compact
            items={[
              {
                id: j.id,
                slug: j.slug,
                name: j.name,
                summary: j.summary,
                color: j.color,
                imageFile: j.imageFile,
                imageAlt: j.imageAlt,
                votes: current.votes,
              },
            ]}
          />
        </section>
      ) : (
        <p className="vote-lead" role="status">
          いまは投票を受け付けていません。
        </p>
      )}

      {j.description && (
        <section aria-labelledby="detail-about">
          <h2 id="detail-about" className="detail-h2">
            {j.name}ってどんなクラゲ?
          </h2>
          <p className="detail-desc">{j.description}</p>
        </section>
      )}

      {rows.length > 0 && (
        <section aria-labelledby="detail-taxonomy">
          <h2 id="detail-taxonomy" className="detail-h2">
            分類
          </h2>
          <dl className="card detail-taxonomy">
            {rows.map(([label, value]) => (
              <div key={label} className="detail-taxonomy-row">
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {related.length > 0 && (
        <section aria-labelledby="detail-related">
          <h2 id="detail-related" className="detail-h2">
            同じ色のクラゲ
          </h2>
          <ul className="detail-related">
            {related.map((r) => (
              <li key={r.id}>
                <Link href={`/vote/${r.slug}`} className="card detail-related-link">
                  <span className="detail-related-dot" style={{ background: r.color }} aria-hidden="true" />
                  {r.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

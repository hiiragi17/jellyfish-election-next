import { cache } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CommentSection } from "@/components/comments/CommentSection";
import { SpeciesKurage } from "@/components/jellyfish/SpeciesKurage";
import { PhotoCredit } from "@/components/photos/PhotoCredit";
import { ShareButtons } from "@/components/share/ShareButtons";
import { VoteList } from "@/components/vote/VoteList";
import { getComments, getDetailPageData } from "@/lib/cache/loaders";
import type { Jellyfish as JellyfishRow } from "@/lib/db/schema";
import { cheerShareText, jellyfishPageUrl } from "@/lib/share/share";
import { SITE_NAME, siteUrl } from "@/lib/site";
import { turnstileSiteKey } from "@/lib/vote/turnstile";

// ビルド時に作り置きしない(データは src/lib/cache/loaders.ts のキャッシュから。書きこむと捨てる)
export const dynamic = "force-dynamic";

/** generateMetadata とページ本体が同じ slug で呼ぶので、1リクエスト内では1回だけ取る */
const getDetail = cache((slug: string) => getDetailPageData(slug));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await getDetail(slug);
  if (data.status !== "found") return { title: "クラゲ" };
  const { name, summary } = data.jellyfish;
  const title = `${name} | ${SITE_NAME}`;
  const url = `/vote/${encodeURIComponent(data.jellyfish.slug)}`;
  // openGraph・twitter はレイアウトの値と浅くマージされる(丸ごと置き換わる)ので、残したい項目も書く。
  // 画像は書かない(書くと、このフォルダの opengraph-image / twitter-image より優先されてしまう)
  return {
    title: name,
    description: summary,
    openGraph: { type: "website", siteName: SITE_NAME, locale: "ja_JP", title, description: summary, url },
    twitter: { card: "summary_large_image", title, description: summary },
  };
}

/** コメント(#11)。読み込めなくてもページは出す(コメント欄だけ「読み込めませんでした」にする) */
async function loadComments(jellyfishId: number) {
  try {
    return await getComments(jellyfishId);
  } catch (e) {
    console.error("コメントを読み込めませんでした", e);
    return null;
  }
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
  const comments = await loadComments(j.id);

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
            preload
            sizes="(max-width: 900px) 100vw, 900px"
            className="vote-photo-img"
          />
        ) : (
          <SpeciesKurage slug={j.slug} width={180} />
        )}
      </div>
      <PhotoCredit file={j.imageFile} />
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
            siteUrl={siteUrl()}
            turnstileSiteKey={turnstileSiteKey()}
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

      <section className="detail-share" aria-labelledby="detail-share-title">
        <h2 id="detail-share-title" className="detail-h2">
          このクラゲを共有
        </h2>
        <ShareButtons text={cheerShareText(j.name)} url={jellyfishPageUrl(siteUrl(), j.slug)} subject={j.name} />
      </section>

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

      <CommentSection jellyfishId={j.id} jellyfishName={j.name} comments={comments} />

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

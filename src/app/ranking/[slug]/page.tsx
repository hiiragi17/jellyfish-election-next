import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RankingView } from "@/components/ranking/RankingView";
import { getDb } from "@/lib/db";
import { rankingMetadata } from "@/lib/vote/ranking-metadata";
import { loadRankingPageData } from "@/lib/vote/page-data";

export const dynamic = "force-dynamic";

/** generateMetadata とページ本体が同じ slug で呼ぶので、1リクエスト内では1回だけ取る */
const getRound = cache((slug: string) => loadRankingPageData(getDb, slug));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await getRound(slug);
  return rankingMetadata(data, `/ranking/${encodeURIComponent(slug)}`);
}

/** 過去の回(や、いま開催中の回)の開票結果。まだ始まっていない回や、ない回は 404。 */
export default async function RoundRankingPage({ params }: Props) {
  const { slug } = await params;
  const data = await getRound(slug);
  if (data.status === "not_found") notFound();
  return <RankingView data={data} />;
}

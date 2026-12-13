import { cache } from "react";
import type { Metadata } from "next";
import { RankingView } from "@/components/ranking/RankingView";
import { getRankingPageData } from "@/lib/cache/loaders";
import { rankingMetadata } from "@/lib/vote/ranking-metadata";

// ビルド時に作り置きしない(データは src/lib/cache/loaders.ts のキャッシュから。書きこむと捨てる)
export const dynamic = "force-dynamic";

/** generateMetadata とページ本体で、1リクエスト内では1回だけ取る */
const getLatest = cache(() => getRankingPageData());

export async function generateMetadata(): Promise<Metadata> {
  return rankingMetadata(await getLatest(), "/ranking");
}

/** いちばん新しい回(開催中ならその回、終わっていれば直近の回)の開票結果。 */
export default async function RankingPage() {
  const data = await getLatest();
  // slug を指定しないので not_found にはならない
  return <RankingView data={data.status === "not_found" ? { status: "empty" } : data} />;
}

import type { Metadata } from "next";
import { RankingView } from "@/components/ranking/RankingView";
import { getDb } from "@/lib/db";
import { loadRankingPageData } from "@/lib/vote/page-data";

export const metadata: Metadata = { title: "開票結果 | クラゲ総選挙" };

// 票数は毎回その場で数える(ビルド時に作り置きしない)
export const dynamic = "force-dynamic";

/** いちばん新しい回(開催中ならその回、終わっていれば直近の回)の開票結果。 */
export default async function RankingPage() {
  const data = await loadRankingPageData(getDb);
  // slug を指定しないので not_found にはならない
  return <RankingView data={data.status === "not_found" ? { status: "empty" } : data} />;
}

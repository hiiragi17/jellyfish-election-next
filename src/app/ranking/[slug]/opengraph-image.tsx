import { getRankingPageData } from "@/lib/cache/loaders";
import { renderRankingCard } from "@/lib/og/ranking-card";

// ビルド時に作り置きしない(ビルドでは DB に繋がない。データは src/lib/cache/loaders.ts のキャッシュから)
export const dynamic = "force-dynamic";

// 中身は src/lib/og/ranking-card.tsx の RANKING_OG_ALT、src/lib/og/parts.tsx の OG_SIZE・OG_CONTENT_TYPE と同じ(ここは値を直接書く決まり)
export const alt = "クラゲ総選挙の開票結果カード(回の名前と上位3位のクラゲ・票数)";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return renderRankingCard(getRankingPageData, slug);
}

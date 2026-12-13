import { getJellyfish } from "@/lib/cache/loaders";
import { renderJellyfishCard } from "@/lib/og/jellyfish-card";

// クラゲは管理画面で直せるので、ビルド時に作り置きしない(ビルドでは DB に繋がない)
export const dynamic = "force-dynamic";

// 中身は src/lib/og/jellyfish-card.tsx の OG_SIZE・OG_CONTENT_TYPE・OG_ALT と同じ(ここは値を直接書く決まり)
export const alt = "クラゲ総選挙のクラゲ紹介カード(クラゲの名前・ひとこと・イラスト)";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return renderJellyfishCard(getJellyfish, slug);
}

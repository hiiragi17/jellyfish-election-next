import { renderOmikujiCover } from "@/lib/og/omikuji-card";

// ビルドでは Google Fonts を取りに行かず、表示のときに作る
export const dynamic = "force-dynamic";

// 中身は src/lib/og/parts.tsx の OG_SIZE・OG_CONTENT_TYPE と同じ(ここは値を直接書く決まり)
export const alt = "クラゲおみくじ(今年の相棒クラゲは、だれ?)";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  return renderOmikujiCover();
}

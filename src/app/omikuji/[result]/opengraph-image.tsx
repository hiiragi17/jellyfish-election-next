import { getJellyfish } from "@/lib/cache/loaders";
import { renderOmikujiResult } from "@/lib/og/omikuji-card";
import { parseResult } from "@/lib/omikuji/result";

export const dynamic = "force-dynamic";

// 中身は src/lib/og/parts.tsx の OG_SIZE・OG_CONTENT_TYPE と同じ(ここは値を直接書く決まり)
export const alt = "クラゲおみくじの結果(運勢と今年の相棒クラゲ)";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ result: string }> }) {
  const { result } = await params;
  return renderOmikujiResult(parseResult(result), getJellyfish);
}

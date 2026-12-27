import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OmikujiView } from "@/components/omikuji/OmikujiView";
import { FORTUNES } from "@/lib/omikuji/omikuji";
import { parseResult } from "@/lib/omikuji/result";
import { SITE_NAME, siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ result: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { result } = await params;
  const draw = parseResult(result);
  if (!draw) return {};
  const title = `${draw.year}年の運勢は${FORTUNES[draw.fortune].rank}`;
  const description = "クラゲおみくじの結果。あなたも引いて、今年の相棒クラゲを見つけよう。";
  const fullTitle = `${title} | ${SITE_NAME}`;
  return {
    title,
    description,
    // 結果ごとのページは中身がほぼ同じなので、検索には載せない
    robots: { index: false },
    openGraph: { type: "website", siteName: SITE_NAME, locale: "ja_JP", title: fullTitle, description, url: `${siteUrl()}/omikuji/${result}` },
    twitter: { card: "summary_large_image", title: fullTitle, description },
  };
}

export default async function OmikujiResultPage({ params }: Props) {
  const { result } = await params;
  const draw = parseResult(result);
  if (!draw) redirect("/omikuji");
  return <OmikujiView friend={{ year: draw.year, rank: FORTUNES[draw.fortune].rank, slug: draw.slug }} />;
}

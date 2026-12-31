import type { Metadata } from "next";
import { OmikujiView } from "@/components/omikuji/OmikujiView";
import { SITE_NAME, siteUrl } from "@/lib/site";

const TITLE = "クラゲおみくじ";
const DESCRIPTION = "おみくじを引いて、今年の相棒クラゲと運勢を占おう。相棒が決まったら、投票で応援。";

export function generateMetadata(): Metadata {
  const title = `${TITLE} | ${SITE_NAME}`;
  // openGraph・twitter はレイアウトの値と浅くマージされる(丸ごと置き換わる)ので、残したい項目も書く。画像は opengraph-image が入れる
  return {
    title: TITLE,
    description: DESCRIPTION,
    openGraph: { type: "website", siteName: SITE_NAME, locale: "ja_JP", title, description: DESCRIPTION, url: `${siteUrl()}/omikuji` },
    twitter: { card: "summary_large_image", title, description: DESCRIPTION },
  };
}

// クラゲや回の状態が変わったら反映したいので、ビルド時に作り置きしない
export const dynamic = "force-dynamic";

export default function OmikujiPage() {
  return <OmikujiView />;
}

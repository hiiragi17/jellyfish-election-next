import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/site";
import type { RankingPageData } from "./page-data";

/**
 * 開票結果ページのメタデータ(タイトル・説明文・OGP)。
 * openGraph・twitter はレイアウトの値と浅くマージされる(丸ごと置き換わる)ので、残したい項目も書く。
 * 画像は書かない(書くと、このフォルダの opengraph-image / twitter-image より優先されてしまう)。
 */
export function rankingMetadata(data: RankingPageData, url: string): Metadata {
  if (data.status !== "ready") return { title: "開票結果" };
  const { election, open, items, total } = data;
  const title = `${election.title}の結果`;
  const firsts = items.filter((i) => i.rank === 1).map((i) => i.name).join("・");
  const description =
    total === 0
      ? `${SITE_NAME}「${election.title}」の開票結果。まだ票が入っていません。`
      : open
        ? `${SITE_NAME}「${election.title}」の途中経過。いまの1位は${firsts}(全${total.toLocaleString("ja-JP")}票)。`
        : `${SITE_NAME}「${election.title}」の最終結果。1位は${firsts}(全${total.toLocaleString("ja-JP")}票)。`;
  const fullTitle = `${title} | ${SITE_NAME}`;
  return {
    title,
    description,
    openGraph: { type: "website", siteName: SITE_NAME, locale: "ja_JP", title: fullTitle, description, url },
    twitter: { card: "summary_large_image", title: fullTitle, description },
  };
}

import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/site";
import type { RankingPageData } from "./page-data";
import { rankingVersion } from "./ranking-version";

/**
 * 開票結果ページのメタデータ(タイトル・説明文・OGP)。
 * openGraph・twitter はレイアウトの値と浅くマージされる(丸ごと置き換わる)ので、残したい項目も書く。
 * 画像は、このフォルダの opengraph-image / twitter-image の URL に `?v=<カードの版>` を付けて書く。
 * 自動で付く URL は中身が変わっても同じで、X などが古い画像を持ち続けるため。票・受付状態・名前が変わると URL が変わるようにする。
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
  const image = (name: string) => [{ url: `${url}/${name}?v=${rankingVersion(data)}`, width: 1200, height: 630 }];
  return {
    title,
    description,
    openGraph: { type: "website", siteName: SITE_NAME, locale: "ja_JP", title: fullTitle, description, url, images: image("opengraph-image") },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: image("twitter-image") },
  };
}

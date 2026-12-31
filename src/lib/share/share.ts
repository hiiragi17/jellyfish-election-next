import { SITE_NAME } from "@/lib/site";

const HASHTAG = `#${SITE_NAME}`;

/** 投票したあとの共有の文面。 */
export function votedShareText(name: string): string {
  return `${SITE_NAME}で${name}に投票しました! ${HASHTAG}`;
}

/** 投票していなくても出す「このクラゲを共有」の文面(投票したとは書かない)。 */
export function cheerShareText(name: string): string {
  return `${SITE_NAME}で${name}を応援しよう! ${HASHTAG}`;
}

/** クラゲ詳細ページの絶対 URL。`base` は `siteUrl()` の値(末尾の / なし)。 */
export function jellyfishPageUrl(base: string, slug: string): string {
  return `${base}/vote/${encodeURIComponent(slug)}`;
}

/** X の投稿画面の URL(SDK は使わず、新しいタブで開くだけ)。 */
export function xIntentUrl(text: string, url: string): string {
  const params = new URLSearchParams({ text, url });
  return `https://x.com/intent/post?${params.toString()}`;
}

/** クラゲおみくじの結果を共有するときの文面。 */
export function omikujiShareText({ year, rank, name }: { year: string; rank: string; name: string }): string {
  return `${SITE_NAME}のおみくじで、${year}年の運勢は${rank}!相棒は${name} ${HASHTAG} #クラゲおみくじ`;
}

/** 開票結果を共有するときの文面。受付中は「途中経過」、終わった回は「結果」。1位が同票なら全員の名前を並べる。 */
export function resultShareText({ title, open, firstNames }: { title: string; open: boolean; firstNames: string[] }): string {
  const firsts = firstNames.join("・");
  return open
    ? `${SITE_NAME}「${title}」の途中経過、いまの1位は${firsts}! ${HASHTAG}`
    : `${SITE_NAME}「${title}」の結果、1位は${firsts}! ${HASHTAG}`;
}

/** 回ごとの開票結果ページの絶対 URL(新しい回が始まっても、共有した回の結果を指したままにする)。 */
export function rankingPageUrl(base: string, slug: string, version?: string): string {
  const url = `${base}/ranking/${encodeURIComponent(slug)}`;
  // カードの版を付けた別の URL にして、X などが前のカードを使い回さないようにする
  return version === undefined ? url : `${url}?v=${version}`;
}

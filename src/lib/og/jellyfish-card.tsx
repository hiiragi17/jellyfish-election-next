import { ImageResponse } from "next/og";
import type { Jellyfish } from "@/lib/db/schema";
import { SITE_NAME } from "@/lib/site";
import { loadSubsetFont } from "./font";
import { DEFAULT_COLOR, FONT_NAME, JellyfishArt, OG_SIZE, SpeciesArt } from "./parts";

export { OG_CONTENT_TYPE, OG_SIZE } from "./parts";
export const OG_ALT = `${SITE_NAME}のクラゲ紹介カード(クラゲの名前・ひとこと・イラスト)`;

const CTA = "推しのクラゲに投票しよう";

/** 名前の枠の幅(px)。全角1文字 ≒ 文字の大きさ1つ分として数える(半角はこれより狭いので、はみ出さない) */
const NAME_WIDTH = 600;
/** 1行に収めると、これより小さくなる名前は2行にする(小さすぎると読めない) */
const MIN_ONE_LINE_SIZE = 44;

/**
 * 名前の文字の大きさ。ふつうは1行に収める。管理画面では40文字まで登録できるので、
 * 長い名前は2行に折り返して、2行に収まる大きさにする(40文字で 30px)。
 */
export function nameSize(name: string): number {
  const len = Math.max(1, [...name].length);
  const oneLine = Math.floor(NAME_WIDTH / len);
  if (oneLine >= MIN_ONE_LINE_SIZE) return Math.min(92, oneLine);
  // 折り返しは文字単位なので、1行目に入る文字数(半分を切り上げ)で大きさを決める(奇数文字でも3行にならない)
  return Math.min(MIN_ONE_LINE_SIZE, Math.floor(NAME_WIDTH / Math.ceil(len / 2)));
}

/** `slug` は、種ごとの絵を選ぶのに使う。クラゲを読めなかったとき(サイト共通の中身)は null で、汎用のクラゲを描く */
export type CardContent = { slug: string | null; name: string | null; summary: string | null; color: string };

/** OGP 画像の中身。`withText` が false(フォントが取れなかった)なら、文字を描かない(豆腐になるため) */
export function JellyfishCard({ slug, name, summary, color, withText }: CardContent & { withText: boolean }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        padding: "0 72px",
        gap: 56,
        background: `linear-gradient(135deg, ${color}, #5a56c9)`,
        fontFamily: FONT_NAME,
      }}
    >
      <div style={{ display: "flex", flex: "none", filter: "drop-shadow(0 0 24px rgba(255,255,255,0.55))" }}>
        {slug === null ? <JellyfishArt color={color} /> : <SpeciesArt slug={slug} />}
      </div>
      {withText ? (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            flex: 1,
            padding: "44px 48px",
            borderRadius: 40,
            background: "rgba(18, 48, 90, 0.78)",
            color: "#fff",
          }}
        >
          <div style={{ display: "flex", fontSize: 32, color: "#ffd6ea" }}>{SITE_NAME}</div>
          <div style={{ display: "flex", marginTop: 12, fontSize: name ? nameSize(name) : 72, lineHeight: 1.15 }}>
            {name ?? SITE_NAME}
          </div>
          {summary ? (
            <div style={{ display: "block", marginTop: 20, fontSize: 32, lineHeight: 1.5, lineClamp: 3 }}>{summary}</div>
          ) : null}
          <div style={{ display: "flex", marginTop: 28, fontSize: 30, color: "#ffd6ea" }}>{CTA}</div>
        </div>
      ) : null}
    </div>
  );
}

/** slug のクラゲを探す関数。本番ではキャッシュ越しに読む(src/lib/cache/loaders.ts)。 */
export type FindJellyfish = (slug: string) => Promise<Pick<Jellyfish, "name" | "summary" | "color"> | null | undefined>;

/** slug のクラゲを探す。見つからない・DB に繋がらないときは null(サイト共通の中身にする) */
async function findContent(find: FindJellyfish, slug: string): Promise<CardContent | null> {
  try {
    const row = await find(slug);
    return row ? { slug, name: row.name, summary: row.summary, color: row.color } : null;
  } catch (error) {
    console.error("OGP 画像のクラゲを読めませんでした", error);
    return null;
  }
}

/** クラゲ詳細(/vote/[slug])の OGP 画像を作る。 */
export async function renderJellyfishCard(
  find: FindJellyfish,
  slug: string,
  loadFont: (text: string) => Promise<ArrayBuffer | null> = (text) => loadSubsetFont(text),
): Promise<ImageResponse> {
  const content = (await findContent(find, slug)) ?? { slug: null, name: null, summary: null, color: DEFAULT_COLOR };
  const font = await loadFont([SITE_NAME, CTA, content.name ?? "", content.summary ?? ""].join(""));
  return new ImageResponse(<JellyfishCard {...content} withText={font !== null} />, {
    ...OG_SIZE,
    fonts: font ? [{ name: FONT_NAME, data: font, weight: 700, style: "normal" }] : undefined,
  });
}

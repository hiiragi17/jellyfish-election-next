import { ImageResponse } from "next/og";
import { getJellyfishBySlug, type Db } from "@/lib/db/queries";
import { SITE_NAME } from "@/lib/site";
import { loadSubsetFont } from "./font";

/** OGP 画像の大きさ(X・Facebook とも 1.91:1 の大きい画像で出る) */
export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";
export const OG_ALT = `${SITE_NAME}のクラゲ紹介カード(クラゲの名前・ひとこと・イラスト)`;

const DEFAULT_COLOR = "#ff9ecb";
const NAVY = "#12305a";
const FONT_NAME = "Zen Maru Gothic";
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

/** 傘と触手(src/components/jellyfish/Jellyfish.tsx と同じ形。next/og は CSS 変数・アニメーションを使えないので色を直接書く) */
function JellyfishArt({ color }: { color: string }) {
  return (
    <svg width="300" height="420" viewBox="0 0 200 280">
      {["M62 128 C52 165 76 190 60 240", "M100 134 C108 175 90 205 102 265", "M140 128 C150 165 126 190 142 238"].map((d) => (
        <path key={d} d={d} fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" opacity="0.9" />
      ))}
      <path
        d="M28 120 C28 56 66 20 100 20 C134 20 172 56 172 120 C160 128 152 122 142 130 C130 138 118 128 100 134 C82 128 70 138 58 130 C48 122 40 128 28 120 Z"
        fill={color}
        stroke="rgba(255,255,255,0.85)"
        strokeWidth="2"
      />
      <ellipse cx="70" cy="52" rx="18" ry="9" transform="rotate(-25 70 52)" fill="#fff" opacity="0.6" />
      <circle cx="78" cy="88" r="5.5" fill={NAVY} />
      <circle cx="122" cy="88" r="5.5" fill={NAVY} />
      <path d="M92 98 Q100 108 108 98" fill="none" stroke={NAVY} strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export type CardContent = { name: string | null; summary: string | null; color: string };

/** OGP 画像の中身。`withText` が false(フォントが取れなかった)なら、文字を描かない(豆腐になるため) */
export function JellyfishCard({ name, summary, color, withText }: CardContent & { withText: boolean }) {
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
        <JellyfishArt color={color} />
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

/** slug のクラゲを探す。見つからない・DB に繋がらないときは null(サイト共通の中身にする) */
async function findContent(getDatabase: () => Db, slug: string): Promise<CardContent | null> {
  try {
    const row = await getJellyfishBySlug(getDatabase(), slug);
    return row ? { name: row.name, summary: row.summary, color: row.color } : null;
  } catch (error) {
    console.error("OGP 画像のクラゲを読めませんでした", error);
    return null;
  }
}

/** クラゲ詳細(/vote/[slug])の OGP 画像を作る。 */
export async function renderJellyfishCard(
  getDatabase: () => Db,
  slug: string,
  loadFont: (text: string) => Promise<ArrayBuffer | null> = (text) => loadSubsetFont(text),
): Promise<ImageResponse> {
  const content = (await findContent(getDatabase, slug)) ?? { name: null, summary: null, color: DEFAULT_COLOR };
  const font = await loadFont([SITE_NAME, CTA, content.name ?? "", content.summary ?? ""].join(""));
  return new ImageResponse(<JellyfishCard {...content} withText={font !== null} />, {
    ...OG_SIZE,
    fonts: font ? [{ name: FONT_NAME, data: font, weight: 700, style: "normal" }] : undefined,
  });
}

/** おみくじの OGP 画像。ページ用(紅白のお正月)と、引いた結果用(運勢ごとの色)。 */
import { ImageResponse } from "next/og";
import type { Jellyfish } from "@/lib/db/schema";
import { FORTUNES, type Draw } from "@/lib/omikuji/omikuji";
import { SITE_NAME } from "@/lib/site";
import { loadSubsetFont } from "./font";
import { FONT_NAME, NAVY, OG_SIZE, SpeciesArt } from "./parts";

const TITLE = "クラゲおみくじ";
const COVER_LEAD = "今年の相棒クラゲは、だれ?";
const PARTNER_LABEL = "今年の相棒";
const INVITE = "あなたも引いてみて";

/** 運勢ごとの色(`FORTUNES` と同じ並び)。`ink` は白い札の上の文字(4.5:1 以上)、`bg` は背景 */
export const FORTUNE_COLORS = [
  { ink: "#8a5a00", frame: "#e8b52a", bg: ["#6b4300", "#c78f12"] }, // 大吉: 金
  { ink: "#b4232f", frame: "#d9393f", bg: ["#7d1420", "#d9484a"] }, // 中吉: 赤
  { ink: "#a8246a", frame: "#e5609e", bg: ["#6d1a52", "#d55f9a"] }, // 小吉: 桃
  { ink: "#17663f", frame: "#35a06a", bg: ["#0d4330", "#2f8f68"] }, // 吉: 緑
  { ink: "#24509e", frame: "#4a7fd6", bg: ["#101a4a", "#3565b0"] }, // 末吉: 青
] as const;

/** 運勢の札の中で、相棒の名前が使える幅(px)。名前は管理画面で40文字まで登録できる */
const NAME_WIDTH = 560;
export function partnerNameSize(name: string): number {
  const len = Math.max(1, [...name].length);
  const oneLine = Math.floor(NAME_WIDTH / len);
  // 1行だと小さくなりすぎる名前は、2行に折り返す
  return oneLine >= 36 ? Math.min(64, oneLine) : Math.floor(NAME_WIDTH / Math.ceil(len / 2));
}

/** 下の端の青海波(飾り) */
function Waves() {
  return (
    <svg width={1200} height={150} viewBox="0 0 1200 150" style={{ position: "absolute", left: 0, bottom: 0 }}>
      {Array.from({ length: 16 }, (_, i) =>
        [70, 48, 26].map((r) => <circle key={`${i}-${r}`} cx={i * 80} cy={i % 2 ? 150 : 120} r={r} fill="none" stroke="#fff" strokeOpacity="0.14" strokeWidth="3" />),
      )}
    </svg>
  );
}

const frame = { width: "100%", height: "100%", display: "flex", position: "relative", fontFamily: FONT_NAME, color: "#fff" } as const;

export function OmikujiCoverCard({ withText }: { withText: boolean }) {
  return (
    <div style={{ ...frame, background: "linear-gradient(135deg, #b4232f, #e04a3f 55%, #f08a4b)" }}>
      <Waves />
      <div style={{ display: "flex", position: "absolute", left: 800, top: 70 }}>
        <SpeciesArt slug="mizukurage" width={320} />
      </div>
      <div style={{ display: "flex", position: "absolute", left: 640, top: 260 }}>
        <SpeciesArt slug="akakurage" width={170} />
      </div>
      <div style={{ display: "flex", position: "absolute", left: 1030, top: 330 }}>
        <SpeciesArt slug="kabutokurage" width={130} />
      </div>
      {withText ? (
        <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: 80, top: 80 }}>
          <div style={{ display: "flex", fontSize: 34, color: "#ffe7b0" }}>{SITE_NAME}</div>
          <div style={{ display: "flex", marginTop: 24, fontSize: 108, lineHeight: 1.15 }}>クラゲ</div>
          <div style={{ display: "flex", fontSize: 108, lineHeight: 1.15 }}>おみくじ</div>
          <div style={{ display: "flex", marginTop: 40, padding: "14px 34px", borderRadius: 60, background: "#fff8e8", color: "#b4232f", fontSize: 36 }}>
            {COVER_LEAD}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function OmikujiResultCard({ year, fortune, slug, name, withText }: Draw & { name: string; withText: boolean }) {
  const colors = FORTUNE_COLORS[fortune];
  return (
    <div style={{ ...frame, alignItems: "center", justifyContent: "space-between", padding: "0 60px 0 90px", background: `linear-gradient(135deg, ${colors.bg[0]}, ${colors.bg[1]})` }}>
      <Waves />
      <div style={{ display: "flex", filter: "drop-shadow(0 0 24px rgba(255,255,255,0.6))" }}>
        <SpeciesArt slug={slug} width={300} />
      </div>
      {withText ? (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            width: 640,
            height: 540,
            paddingTop: 30,
            background: "#fffaf0",
            border: `12px solid ${colors.frame}`,
            borderRadius: 36,
            color: NAVY,
          }}
        >
          <div style={{ display: "flex", fontSize: 30, color: colors.ink }}>{`${TITLE} ${year}`}</div>
          <div style={{ display: "flex", fontSize: 170, lineHeight: 1.2, color: colors.ink }}>{FORTUNES[fortune].rank}</div>
          <div style={{ display: "flex", fontSize: 30 }}>{PARTNER_LABEL}</div>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", width: NAME_WIDTH, marginTop: 6, fontSize: partnerNameSize(name), lineHeight: 1.2 }}>{name}</div>
          <div style={{ display: "flex", marginTop: 16, fontSize: 28, color: "#4a5a80" }}>{INVITE}</div>
        </div>
      ) : null}
    </div>
  );
}

type FontLoader = (text: string) => Promise<ArrayBuffer | null>;
const defaultFont: FontLoader = (text) => loadSubsetFont(text);

const respond = (node: React.ReactElement, font: ArrayBuffer | null) =>
  new ImageResponse(node, { ...OG_SIZE, fonts: font ? [{ name: FONT_NAME, data: font, weight: 700, style: "normal" }] : undefined });

/** `/omikuji` の OGP 画像。 */
export async function renderOmikujiCover(loadFont: FontLoader = defaultFont): Promise<ImageResponse> {
  const font = await loadFont([SITE_NAME, TITLE, COVER_LEAD].join(""));
  return respond(<OmikujiCoverCard withText={font !== null} />, font);
}

/** `/omikuji/<結果>` の OGP 画像。結果が読めない・クラゲがいないときは、ページ用の画像にする。 */
export async function renderOmikujiResult(
  result: Draw | null,
  find: (slug: string) => Promise<Pick<Jellyfish, "name"> | null | undefined>,
  loadFont: FontLoader = defaultFont,
): Promise<ImageResponse> {
  if (!result) return renderOmikujiCover(loadFont);
  let name: string | undefined;
  try {
    name = (await find(result.slug))?.name;
  } catch (error) {
    console.error("OGP 画像のクラゲを読めませんでした", error);
  }
  if (!name) return renderOmikujiCover(loadFont);
  const font = await loadFont([TITLE, result.year, FORTUNES[result.fortune].rank, PARTNER_LABEL, name, INVITE].join(""));
  return respond(<OmikujiResultCard {...result} name={name} withText={font !== null} />, font);
}
